import { describe, it, expect } from 'vitest';
import { formatDateBR, formatDateTimeBR, summarizeWeeklyReference, toDateValue } from './dataReference';

describe('dataReference', () => {
    it('formata datas em vários formatos', () => {
        expect(formatDateBR('2026-12-07')).toBe('07/12/2026');
        expect(formatDateBR('7/12/2026')).toBe('07/12/2026');
        expect(formatDateBR(new Date(2026, 11, 7))).toBe('07/12/2026');
        expect(formatDateBR({ toDate: () => new Date(2026, 11, 7) })).toBe('07/12/2026');
        expect(formatDateBR({ seconds: new Date(2026, 11, 7, 12).getTime() / 1000 })).toBe('07/12/2026');
        expect(formatDateBR('')).toBe('');
        expect(formatDateBR('lixo')).toBe('');
        expect(toDateValue(null)).toBeNull();
    });

    it('formata data e hora', () => {
        expect(formatDateTimeBR(new Date(2026, 11, 7, 9, 5))).toBe('07/12/2026 às 09:05');
        expect(formatDateTimeBR(undefined)).toBe('');
    });

    it('resume a semana mais recente e o último lançamento', () => {
        const r = summarizeWeeklyReference([
            { date: '30/11/2026', createdAt: new Date(2026, 11, 1, 10, 0) },
            { date: '2026-12-07', createdAt: new Date(2026, 11, 8, 9, 0) },
            { date: '23/11/2026', createdAt: new Date(2026, 10, 24, 9, 0), updatedAt: new Date(2026, 11, 10, 8, 0) }
        ]);
        expect(r.count).toBe(3);
        expect(r.weekDate).toBe('07/12/2026');
        expect(formatDateTimeBR(r.launchedAt)).toBe('10/12/2026 às 08:00');
    });

    it('lida com lista vazia', () => {
        expect(summarizeWeeklyReference([])).toEqual({ count: 0, weekDate: '', launchedAt: null });
    });
});
