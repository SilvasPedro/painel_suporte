import { describe, it, expect } from 'vitest';
import { isChristmasSeason, createPile, addSnow, smoothPile, PILE_MAX, PILE_STEP } from './christmasMode';

describe('isChristmasSeason', () => {
    it('vale de 1º de dezembro a 6 de janeiro', () => {
        expect(isChristmasSeason(new Date(2026, 11, 1))).toBe(true);
        expect(isChristmasSeason(new Date(2026, 11, 25))).toBe(true);
        expect(isChristmasSeason(new Date(2027, 0, 6))).toBe(true);
    });

    it('fica desligada fora da temporada', () => {
        expect(isChristmasSeason(new Date(2026, 10, 30))).toBe(false);
        expect(isChristmasSeason(new Date(2027, 0, 7))).toBe(false);
        expect(isChristmasSeason(new Date(2026, 5, 15))).toBe(false);
    });
});

describe('acúmulo de neve', () => {
    it('cria uma coluna a cada PILE_STEP px', () => {
        expect(createPile(600).length).toBe(600 / PILE_STEP + 1);
    });

    it('soma neve na coluna e espalha nos vizinhos', () => {
        const pile = createPile(600);
        addSnow(pile, 300, 1);
        const i = Math.round(300 / PILE_STEP);
        expect(pile[i]).toBe(1);
        expect(pile[i + 1]).toBeGreaterThan(0);
        expect(pile[i + 1]).toBeLessThan(pile[i]);
        expect(pile[i + 5]).toBe(0);
    });

    it('nunca passa do teto', () => {
        const pile = createPile(120);
        for (let n = 0; n < 500; n++) addSnow(pile, 60, 1);
        expect(Math.max(...pile)).toBeLessThanOrEqual(PILE_MAX);
    });

    it('aceita x fora da tela e suaviza sem estourar', () => {
        const pile = createPile(120);
        addSnow(pile, -50, 1);
        addSnow(pile, 9999, 1);
        smoothPile(pile);
        expect(pile.every((v) => v >= 0 && v <= PILE_MAX)).toBe(true);
    });
});
