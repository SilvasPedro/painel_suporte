import { describe, it, expect, beforeEach } from 'vitest';
import { nextTabIndex, shouldCloseOnKey, isBackdropClick, pushDialog, isTopDialog, dialogDepth } from './modalA11y';

describe('modalA11y', () => {
    it('Tab dá a volta nas pontas e Shift+Tab também', () => {
        expect(nextTabIndex(0, 3, false)).toBe(1);
        expect(nextTabIndex(2, 3, false)).toBe(0);
        expect(nextTabIndex(0, 3, true)).toBe(2);
        expect(nextTabIndex(2, 3, true)).toBe(1);
        expect(nextTabIndex(-1, 3, false)).toBe(0);
        expect(nextTabIndex(-1, 3, true)).toBe(2);
        expect(nextTabIndex(0, 0, false)).toBe(-1);
    });

    it('ESC fecha, exceto se outro componente já tratou ou se é composição de IME', () => {
        expect(shouldCloseOnKey({ key: 'Escape' })).toBe(true);
        expect(shouldCloseOnKey({ key: 'Enter' })).toBe(false);
        expect(shouldCloseOnKey({ key: 'Escape', defaultPrevented: true })).toBe(false);
        expect(shouldCloseOnKey({ key: 'Escape', isComposing: true })).toBe(false);
    });

    it('clique no fundo só fecha se começou e terminou no fundo', () => {
        const overlay = {};
        const inner = {};
        expect(isBackdropClick(overlay, overlay, overlay)).toBe(true);
        expect(isBackdropClick(inner, overlay, overlay)).toBe(false);
        expect(isBackdropClick(overlay, inner, overlay)).toBe(false);
    });

    describe('pilha de diálogos', () => {
        beforeEach(() => { while (dialogDepth() > 0) { /* limpeza abaixo */ break; } });
        it('só o último aberto é o de cima e a ordem volta ao fechar', () => {
            const popA = pushDialog('a');
            const popB = pushDialog('b');
            expect(isTopDialog('b')).toBe(true);
            expect(isTopDialog('a')).toBe(false);
            popB();
            expect(isTopDialog('a')).toBe(true);
            popA();
            expect(isTopDialog('a')).toBe(false);
        });
    });
});
