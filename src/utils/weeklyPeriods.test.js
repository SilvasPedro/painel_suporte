import { describe, it, expect } from 'vitest';
import {
    weekKeyOf, normalizeWeekDate, dateVariants, monthOfWeek, buildWeekCatalog, monthsOfCatalog,
    latestWeeks, weeksOfLatestMonths, weeksOfMonth, weeksOfDate, weeksWithinDays, groupEvalsByWeek
} from './weeklyPeriods';

const weeks = {
    '2026-12-07': { n: 15 },
    '2026-12-01': { n: 18 },
    '2026-11-23': { n: 21 },
    '2026-11-16': { n: 17 },
    '2026-10-26': { n: 21 }
};
const catalog = buildWeekCatalog(weeks);

describe('weeklyPeriods', () => {
    it('reconhece os dois formatos de data e normaliza', () => {
        expect(weekKeyOf('07/12/2026')).toBe('2026-12-07');
        expect(weekKeyOf('2026-10-19')).toBe('2026-10-19');
        expect(weekKeyOf('7/2/2026')).toBe('2026-02-07');
        expect(normalizeWeekDate('2026-10-19')).toBe('19/10/2026');
        expect(normalizeWeekDate('lixo')).toBe('');
        expect(monthOfWeek('2026-10-19')).toBe('10/2026');
        expect(dateVariants('19/10/2026')).toEqual(['19/10/2026', '2026-10-19']);
        expect(dateVariants('')).toEqual([]);
    });

    it('monta o catálogo da semana mais recente para a mais antiga', () => {
        expect(catalog.map((w) => w.key)).toEqual(['2026-12-07', '2026-12-01', '2026-11-23', '2026-11-16', '2026-10-26']);
        expect(catalog[0]).toMatchObject({ date: '07/12/2026', month: '12/2026', n: 15, dates: ['07/12/2026', '2026-12-07'] });
        expect(monthsOfCatalog(catalog)).toEqual(['12/2026', '11/2026', '10/2026']);
    });

    it('seleciona semanas por quantidade, mês, data e janela de dias', () => {
        expect(latestWeeks(catalog, 2).map((w) => w.key)).toEqual(['2026-12-07', '2026-12-01']);
        expect(weeksOfLatestMonths(catalog, 1).map((w) => w.key)).toEqual(['2026-12-07', '2026-12-01']);
        expect(weeksOfLatestMonths(catalog, 2)).toHaveLength(4);
        expect(weeksOfMonth(catalog, '11/2026')).toHaveLength(2);
        expect(weeksOfDate(catalog, '23/11/2026').map((w) => w.key)).toEqual(['2026-11-23']);
        expect(weeksOfDate(catalog, '2026-11-23')).toHaveLength(1);
        // 28 dias a partir de 07/12: inclui 16/11 (21 dias antes) e 23/11, mas não 26/10
        expect(weeksWithinDays(catalog, 28).map((w) => w.key)).toEqual(['2026-12-07', '2026-12-01', '2026-11-23', '2026-11-16']);
        expect(weeksWithinDays(catalog, 0)).toHaveLength(5);
        expect(weeksWithinDays([], 28)).toEqual([]);
    });

    it('catálogo vazio ou inválido não quebra', () => {
        expect(buildWeekCatalog(null)).toEqual([]);
        expect(buildWeekCatalog({ lixo: { n: 1 } })).toEqual([]);
    });

    it('agrupa avaliações com data BR e ISO na mesma semana', () => {
        const groups = groupEvalsByWeek([
            { date: '19/10/2026' }, { date: '2026-10-19' }, { date: '26/10/2026' }, { date: '' }, null
        ]);
        expect(Object.keys(groups).sort()).toEqual(['2026-10-19', '2026-10-26']);
        expect(groups['2026-10-19']).toHaveLength(2);
    });
});
