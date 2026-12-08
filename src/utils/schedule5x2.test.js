import { describe, it, expect } from 'vitest';
import { normalizeOffDays, toggleOffDay, getRowStatus, buildAssignments, SCHEDULE_5X2_START } from './schedule5x2';

describe('escala 5x2', () => {
    it('começa numa segunda-feira, 14/12/2026', () => {
        const [y, m, d] = SCHEDULE_5X2_START.split('-').map(Number);
        expect(new Date(y, m - 1, d).getDay()).toBe(1);
    });

    it('normalizeOffDays tira repetidos, inválidos e ordena', () => {
        expect(normalizeOffDays([6, 0, 6, 9, -1, 'x', '2'])).toEqual([0, 2, 6]);
        expect(normalizeOffDays(null)).toEqual([]);
    });

    it('toggleOffDay liga e desliga', () => {
        expect(toggleOffDay([], 6)).toEqual([6]);
        expect(toggleOffDay([0, 6], 6)).toEqual([0]);
    });

    it('getRowStatus exige exatamente 2 folgas', () => {
        expect(getRowStatus([])).toBe('empty');
        expect(getRowStatus([6])).toBe('incomplete');
        expect(getRowStatus([0, 6])).toBe('ok');
        expect(getRowStatus([0, 1, 6])).toBe('excess');
    });

    it('buildAssignments grava só quem tem folga escolhida', () => {
        expect(buildAssignments({
            a: { name: 'Ana', shift: 'Tarde', offDays: [6, 0], extra: 1 },
            b: { name: 'Bia', offDays: [] }
        })).toEqual({ a: { name: 'Ana', shift: 'Tarde', offDays: [0, 6] } });
    });
});
