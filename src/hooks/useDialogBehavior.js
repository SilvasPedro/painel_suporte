import { useEffect, useId, useRef } from 'react';
import {
    FOCUSABLE_SELECTOR,
    pushDialog,
    isTopDialog,
    lockBodyScroll,
    nextTabIndex,
    shouldCloseOnKey
} from '../utils/modalA11y';

const isVisible = (el) => {
    const style = window.getComputedStyle(el);
    return style.display !== 'none' && style.visibility !== 'hidden' && !el.closest('[hidden]');
};
const focusables = (root) => Array.from(root.querySelectorAll(FOCUSABLE_SELECTOR)).filter(isVisible);

/**
 * Comportamento comum de todo diálogo: ESC fecha, Tab fica preso dentro, o foco volta para quem abriu,
 * a rolagem do fundo trava e, com vários abertos, só o de cima reage.
 * `onClose` é sempre a função de fechar que a tela passa (se ela pede confirmação, ESC e fundo também pedem).
 */
export const useDialogBehavior = (ref, { active = true, onClose, closeOnEsc = true, lockScroll = true } = {}) => {
    const id = useId();
    const closeRef = useRef(onClose);
    useEffect(() => { closeRef.current = onClose; });

    useEffect(() => {
        if (!active) return undefined;
        const root = ref.current;
        if (!root) return undefined;

        const opener = document.activeElement;
        const popDialog = pushDialog(id);
        const unlock = lockScroll ? lockBodyScroll() : null;

        // Foco inicial: campo marcado com autoFocus/data-autofocus, senão o primeiro item focável, senão o próprio diálogo
        if (!root.contains(document.activeElement)) {
            const preferred = root.querySelector('[data-autofocus]');
            const target = preferred || focusables(root)[0] || root;
            target.focus({ preventScroll: true });
        }

        const onKeyDown = (e) => {
            if (!isTopDialog(id)) return;
            if (closeOnEsc && shouldCloseOnKey(e)) {
                e.preventDefault();
                e.stopPropagation(); // quem ouve ESC na janela (modais antigos por baixo) não recebe esta tecla
                closeRef.current?.();
                return;
            }
            if (e.key === 'Tab') {
                const items = focusables(root);
                if (items.length === 0) {
                    e.preventDefault();
                    root.focus({ preventScroll: true });
                    return;
                }
                const inside = root.contains(document.activeElement);
                const idx = inside ? items.indexOf(document.activeElement) : -1;
                const edge = e.shiftKey ? idx <= 0 : idx === items.length - 1;
                if (!inside || edge) {
                    e.preventDefault();
                    items[nextTabIndex(idx, items.length, e.shiftKey)].focus();
                }
            }
        };
        document.addEventListener('keydown', onKeyDown);

        return () => {
            document.removeEventListener('keydown', onKeyDown);
            unlock?.();
            popDialog();
            if (opener && typeof opener.focus === 'function' && document.contains(opener)) {
                opener.focus({ preventScroll: true });
            }
        };
    }, [active, closeOnEsc, lockScroll, id, ref]);

    return id;
};

export default useDialogBehavior;
