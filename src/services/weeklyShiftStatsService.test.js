import { describe, it, expect, vi, beforeEach } from 'vitest';

const store = { current: null, written: null };
const fetchQueryOnce = vi.fn();
const fetchWeekEvals = vi.fn();
const invalidateCollectionCache = vi.fn();

vi.mock('firebase/firestore', () => ({
    doc: (...args) => ({ path: args.slice(1).join('/') }),
    getDoc: async () => ({ exists: () => store.current !== null, data: () => store.current }),
    setDoc: async (_ref, data) => { store.written = data; }
}));
vi.mock('./firebase', () => ({ db: {} }));
vi.mock('./dataCache', () => ({
    fetchQueryOnce: (...a) => fetchQueryOnce(...a),
    invalidateCollectionCache: (...a) => invalidateCollectionCache(...a)
}));
vi.mock('./weeklyEvaluations', () => ({ fetchWeekEvals: (...a) => fetchWeekEvals(...a) }));

import { refreshWeeklyShiftStats } from './weeklyShiftStatsService';

const colabs = [
    { id: 'a', name: 'Ana', shift: 'Abertura' },
    { id: 'n', name: 'Nil', shift: 'Encerramento' }
];
const week = (date, a, n) => [
    { colabId: 'a', date, pontuacao: a },
    { colabId: 'n', date, pontuacao: n }
];
const allEvals = [...week('01/12/2026', 100, 40), ...week('08/12/2026', 80, 60)];

describe('refreshWeeklyShiftStats', () => {
    beforeEach(() => {
        store.current = null;
        store.written = null;
        fetchQueryOnce.mockReset();
        fetchWeekEvals.mockReset();
        invalidateCollectionCache.mockReset();
        fetchQueryOnce.mockImplementation(async (col) => (col === 'collaborators' ? colabs : allEvals));
    });

    it('sem catálogo gravado, reconstrói tudo uma vez (coleção inteira, sem limite)', async () => {
        const stats = await refreshWeeklyShiftStats({ dates: ['08/12/2026'] });
        expect(fetchWeekEvals).not.toHaveBeenCalled();
        expect(fetchQueryOnce).toHaveBeenCalledWith('weekly_evaluations', {}, 0);
        expect(Object.keys(stats.weeks).sort()).toEqual(['2026-12-01', '2026-12-08']);
        expect(store.written.evalCount).toBe(4);
        expect(invalidateCollectionCache).toHaveBeenCalledWith('weekly_evaluations');
    });

    it('com catálogo gravado, lê só a semana mexida e preserva as demais', async () => {
        const first = await refreshWeeklyShiftStats();
        store.current = first;
        fetchWeekEvals.mockResolvedValue(week('08/12/2026', 90, 70));
        const stats = await refreshWeeklyShiftStats({ dates: ['08/12/2026'] });
        expect(fetchWeekEvals).toHaveBeenCalledTimes(1);
        expect(fetchWeekEvals.mock.calls[0][0].dates).toEqual(['08/12/2026', '2026-12-08']);
        expect(fetchWeekEvals.mock.calls[0][1]).toBe(0);
        expect(stats.weeks['2026-12-01'].n).toBe(2);
        expect(stats.weeks['2026-12-08'].day.sum).toBe(90);
        expect(stats.byShift.Abertura).toEqual({ sum: 190, count: 2 });
    });

    it('semana apagada (sem avaliações) sai do catálogo; troca de data atualiza as duas semanas', async () => {
        store.current = await refreshWeeklyShiftStats();
        fetchWeekEvals.mockImplementation(async (w) => (w.dates.includes('08/12/2026') ? [] : week('15/12/2026', 50, 50)));
        const stats = await refreshWeeklyShiftStats({ dates: ['08/12/2026', '15/12/2026'] });
        expect(Object.keys(stats.weeks).sort()).toEqual(['2026-12-01', '2026-12-15']);
        expect(stats.latestWeek.date).toBe('15/12/2026');
    });

    it('não sobrescreve os totais quando a leitura de colaboradores falha', async () => {
        fetchQueryOnce.mockImplementation(async (col) => (col === 'collaborators' ? [] : allEvals));
        expect(await refreshWeeklyShiftStats()).toBeNull();
        expect(store.written).toBeNull();
    });
});
