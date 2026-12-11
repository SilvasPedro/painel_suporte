import { describe, it, expect } from 'vitest';
import { resolveAutoSeason, normalizeSeason } from './seasonMode';
import { normalizeFont, FONTS, DEFAULT_FONT } from './fontMode';

describe('resolveAutoSeason', () => {
    it('Natal de 1 a 26/12', () => {
        expect(resolveAutoSeason(new Date(2026, 11, 1))).toBe('christmas');
        expect(resolveAutoSeason(new Date(2026, 11, 26))).toBe('christmas');
    });
    it('Ano Novo de 27/12 a 6/01', () => {
        expect(resolveAutoSeason(new Date(2026, 11, 27))).toBe('newyear');
        expect(resolveAutoSeason(new Date(2027, 0, 6))).toBe('newyear');
    });
    it('nada fora da temporada', () => {
        expect(resolveAutoSeason(new Date(2027, 0, 7))).toBe('none');
        expect(resolveAutoSeason(new Date(2026, 10, 30))).toBe('none');
    });
});

describe('normalizeSeason', () => {
    it('valores inválidos viram automático', () => {
        expect(normalizeSeason('xyz')).toBe('auto');
        expect(normalizeSeason(null)).toBe('auto');
        expect(normalizeSeason('newyear')).toBe('newyear');
    });
});

describe('fontMode', () => {
    it('aceita só fontes conhecidas e oferece 4', () => {
        Object.keys(FONTS).forEach((id) => expect(normalizeFont(id)).toBe(id));
        expect(normalizeFont('comic-sans')).toBe(DEFAULT_FONT);
        expect(Object.keys(FONTS)).toHaveLength(4);
    });
});
