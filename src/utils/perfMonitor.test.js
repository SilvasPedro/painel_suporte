import { describe, it, expect } from 'vitest';
import { isBadWindow } from './perfMonitor';

describe('perfMonitor.isBadWindow', () => {
    it('janela a 60fps é boa', () => {
        expect(isBadWindow(Array(60).fill(16.7), 16.7)).toBe(false);
    });
    it('janela a ~25fps (40ms) é ruim', () => {
        expect(isBadWindow(Array(40).fill(40), 16.7)).toBe(true);
    });
    it('poucas amostras não decidem', () => {
        expect(isBadWindow(Array(5).fill(80), 16.7)).toBe(false);
    });
    it('monitor de 30Hz com frames estáveis não é ruim', () => {
        expect(isBadWindow(Array(40).fill(33.3), 33.3)).toBe(false);
    });
});
