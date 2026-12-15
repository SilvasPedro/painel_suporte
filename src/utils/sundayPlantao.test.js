import { describe, it, expect } from 'vitest';
import { sundaysOfMonthIso, isDateInCycle, deriveCyclePlantao, mergePlantao, upcomingWorkSundays } from './sundayPlantao';
import { buildCycleDates } from './schedule5x2Cycle';

// 75 dias a partir de qua 16/12/2026. Ana trabalha todo dia; Bia folga nos domingos; Caio folga só em 20/12.
const dates = buildCycleDates();
const days = (fn) => dates.map(fn).join('');
const cycle = {
    startDate: '2026-12-16',
    endDate: '2027-02-28',
    assignments: {
        a: { name: 'Ana', days: days(() => 'T') },
        b: { name: 'Bia', days: days((iso) => (new Date(`${iso}T00:00:00Z`).getUTCDay() === 0 ? 'F' : 'T')) },
        c: { name: 'Caio', days: days((iso) => (iso === '2026-12-20' ? 'F' : iso === '2027-01-03' ? 'H' : 'T')) }
    }
};
const collaborators = [
    { id: 'a', name: 'Ana', shift: 'Manhã I' },
    { id: 'b', name: 'Bia', shift: 'Manhã II' },
    { id: 'c', name: 'Caio', shift: 'Noturno' },
    { id: 'd', name: 'Duda', shift: 'Manhã I' } // fora do ciclo
];

describe('plantão de domingo a partir da escala 5x2', () => {
    it('lista os domingos do mês', () => {
        expect(sundaysOfMonthIso(2026, 11)).toEqual(['2026-12-06', '2026-12-13', '2026-12-20', '2026-12-27']);
        expect(sundaysOfMonthIso(2027, 0)).toEqual(['2027-01-03', '2027-01-10', '2027-01-17', '2027-01-24', '2027-01-31']);
    });

    it('sabe se a data está no período do ciclo', () => {
        expect(isDateInCycle(cycle, '2026-12-15')).toBe(false);
        expect(isDateInCycle(cycle, '2026-12-16')).toBe(true);
        expect(isDateInCycle(cycle, '2027-02-28')).toBe(true);
        expect(isDateInCycle(cycle, '2027-03-07')).toBe(false);
        expect(isDateInCycle(null, '2026-12-20')).toBe(false);
    });

    it('puxa quem trabalha no domingo e deixa de fora folga, feriado e quem não está no ciclo', () => {
        const r = deriveCyclePlantao({ cycle, sundays: sundaysOfMonthIso(2026, 11).concat(sundaysOfMonthIso(2027, 0)), collaborators });
        expect(Object.keys(r)).toEqual(['2026-12-20', '2026-12-27', '2027-01-03', '2027-01-10', '2027-01-17', '2027-01-24', '2027-01-31']);
        expect(r['2026-12-20'].map((c) => c.name)).toEqual(['Ana']); // Bia folga, Caio folga
        expect(r['2026-12-27'].map((c) => c.name)).toEqual(['Ana', 'Caio']);
        expect(r['2027-01-03'].map((c) => c.name)).toEqual(['Ana']); // Caio em feriado
        expect(r['2026-12-27'][0]).toMatchObject({ auto: true, cycle: true, shift: 'Manhã I' });
    });

    it('não calcula domingos antes do ciclo (13/12) nem depois dele', () => {
        const r = deriveCyclePlantao({ cycle, sundays: ['2026-12-13', '2027-03-07'], collaborators });
        expect(r).toEqual({});
        expect(deriveCyclePlantao({ cycle: null, sundays: ['2026-12-20'], collaborators })).toEqual({});
    });

    it('soma os lançamentos manuais sem repetir ninguém', () => {
        const auto = [{ id: 'a', name: 'Ana', auto: true }];
        const manual = [{ id: 'a', name: 'Ana' }, { id: 'd', name: 'Duda' }];
        const merged = mergePlantao(auto, manual);
        expect(merged.map((c) => c.id)).toEqual(['a', 'd']);
        expect(merged[0].auto).toBe(true);
        expect(mergePlantao([], undefined)).toEqual([]);
    });

    it('acha os próximos domingos de trabalho de uma pessoa', () => {
        expect(upcomingWorkSundays(cycle.assignments.c, cycle.startDate, '2026-12-16', 3)).toEqual(['2026-12-27', '2027-01-10', '2027-01-17']);
        expect(upcomingWorkSundays(cycle.assignments.b, cycle.startDate, '2026-12-16')).toEqual([]);
        expect(upcomingWorkSundays(null, cycle.startDate, '2026-12-16')).toEqual([]);
    });
});
