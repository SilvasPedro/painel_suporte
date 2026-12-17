import { describe, it, expect } from 'vitest';
import { computeWeeklyShiftStats, shiftAverageFromStats, latestWeekAverageFromStats, buildWeekBucket, combineWeekBuckets } from './weeklyShiftStats';
import { evaluateCollaboratorBadges } from '../services/userProfile';

const colabs = [
    { id: 'a', name: 'Ana', shift: 'Abertura' },
    { id: 'b', name: 'Bia', shift: 'Abertura' },
    { id: 'n', name: 'Nil', shift: 'Encerramento' }
];
const evals = [
    { colabId: 'a', date: '01/12/2026', pontuacao: 100 },
    { colabId: 'b', date: '01/12/2026', pontuacao: 60 },
    { colabId: 'n', date: '01/12/2026', pontuacao: 40 },
    { colabId: 'a', date: '08/12/2026', pontuacao: 90, shift: 'Abertura' },
    { colabId: 'b', date: '08/12/2026', pontuacao: 70 },
    { colabId: 'n', date: '08/12/2026', pontuacao: 50 },
    { colabId: 'x', date: '08/12/2026', pontuacao: 999 } // sem cadastro: fora do emblema, entra no dia
];

describe('weeklyShiftStats', () => {
    const stats = computeWeeklyShiftStats(evals, colabs);

    it('soma por turno e ignora avaliação sem turno conhecido', () => {
        expect(stats.byShift.Abertura).toEqual({ sum: 320, count: 4 });
        expect(stats.byShift.Encerramento).toEqual({ sum: 90, count: 2 });
        expect(shiftAverageFromStats(stats, 'Abertura')).toBe(80);
        expect(shiftAverageFromStats(stats, 'Intermediário')).toBeNull();
    });

    it('semana mais recente separa Encerramento dos demais (igual a Meu Desempenho)', () => {
        expect(stats.latestWeek.date).toBe('08/12/2026');
        expect(latestWeekAverageFromStats(stats, false)).toBe(Math.round((90 + 70 + 999) / 3));
        expect(latestWeekAverageFromStats(stats, true)).toBe(50);
        expect(latestWeekAverageFromStats(null, true)).toBe(0);
    });

    it('emblema de Desempenho dá o mesmo resultado com todas as avaliações ou só as próprias + totais', () => {
        for (const c of colabs) {
            const full = evaluateCollaboratorBadges({ collaborator: c, allCollaborators: colabs, weeklyEvaluations: evals });
            const own = evaluateCollaboratorBadges({
                collaborator: c,
                allCollaborators: colabs,
                weeklyEvaluations: evals.filter(e => e.colabId === c.id),
                shiftStats: stats
            });
            expect(own.activeBadges.includes('emblema_desempenho')).toBe(full.activeBadges.includes('emblema_desempenho'));
        }
    });

    it('guarda o catálogo de semanas com totais por semana (sem dados individuais)', () => {
        expect(Object.keys(stats.weeks).sort()).toEqual(['2026-12-01', '2026-12-08']);
        expect(stats.weeks['2026-12-08'].n).toBe(4);
        expect(stats.evalCount).toBe(7);
        expect(JSON.stringify(stats.weeks)).not.toMatch(/colabId|Ana|Bia/);
    });

    it('recalcular só uma semana e juntar dá o mesmo resultado que recalcular tudo', () => {
        const partial = { ...stats.weeks };
        // a semana 08/12 foi editada: a Bia passou de 70 para 80
        const edited = evals.map(e => (e.colabId === 'b' && e.date === '08/12/2026' ? { ...e, pontuacao: 80 } : e));
        partial['2026-12-08'] = buildWeekBucket(edited.filter(e => e.date === '08/12/2026'), colabs);
        const viaBuckets = { ...combineWeekBuckets(partial), weeks: partial };
        const viaFull = computeWeeklyShiftStats(edited, colabs);
        expect(viaBuckets).toEqual(viaFull);
    });

    it('semana apagada sai dos totais; datas AAAA-MM-DD entram na mesma semana', () => {
        const mixed = computeWeeklyShiftStats([...evals, { colabId: 'a', date: '2026-12-08', pontuacao: 10, shift: 'Abertura' }], colabs);
        expect(mixed.weeks['2026-12-08'].n).toBe(5);
        const withoutLatest = { ...stats.weeks };
        delete withoutLatest['2026-12-08'];
        const combined = combineWeekBuckets(withoutLatest);
        expect(combined.latestWeek.date).toBe('01/12/2026');
        expect(combined.evalCount).toBe(3);
        expect(combineWeekBuckets({}).latestWeek).toEqual({ date: '', day: { sum: 0, count: 0 }, night: { sum: 0, count: 0 } });
    });
});
