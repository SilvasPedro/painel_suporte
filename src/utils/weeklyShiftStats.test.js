import { describe, it, expect } from 'vitest';
import { computeWeeklyShiftStats, shiftAverageFromStats, latestWeekAverageFromStats } from './weeklyShiftStats';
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
});
