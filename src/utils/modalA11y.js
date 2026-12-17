// Regras de acessibilidade compartilhadas pelos modais (ESC, foco preso, pilha de diálogos).
// Funções puras ou com estado de módulo simples, para serem testadas sem navegador.

export const FOCUSABLE_SELECTOR = [
    'a[href]',
    'button:not([disabled])',
    'input:not([disabled]):not([type="hidden"])',
    'select:not([disabled])',
    'textarea:not([disabled])',
    '[tabindex]:not([tabindex="-1"])',
    '[contenteditable="true"]'
].join(',');

// ---- Pilha de diálogos abertos: só o de cima reage a ESC e Tab ----
const stack = [];

export const pushDialog = (id) => {
    stack.push(id);
    return () => {
        const i = stack.lastIndexOf(id);
        if (i >= 0) stack.splice(i, 1);
    };
};
export const isTopDialog = (id) => stack.length > 0 && stack[stack.length - 1] === id;
export const dialogDepth = () => stack.length;

// ---- Trava de rolagem do fundo (contador, para funcionar com modais empilhados) ----
let lockCount = 0;
let savedOverflow = '';

export const lockBodyScroll = (body = document.body) => {
    if (lockCount === 0) {
        savedOverflow = body.style.overflow;
        body.style.overflow = 'hidden';
    }
    lockCount += 1;
    return () => {
        lockCount = Math.max(0, lockCount - 1);
        if (lockCount === 0) body.style.overflow = savedOverflow;
    };
};

// ---- Foco ----
/** Índice do próximo elemento ao apertar Tab (ou Shift+Tab), dando a volta nas pontas. -1 = nenhum elemento. */
export const nextTabIndex = (current, length, shift) => {
    if (length <= 0) return -1;
    if (current < 0) return shift ? length - 1 : 0;
    if (shift) return current === 0 ? length - 1 : current - 1;
    return current === length - 1 ? 0 : current + 1;
};

/** ESC deve fechar? Ignora teclas já tratadas por outro componente (ex.: lista aberta) e composição de IME. */
export const shouldCloseOnKey = (e) => e.key === 'Escape' && !e.defaultPrevented && !e.isComposing;

/** Clique no fundo só fecha se começou e terminou no próprio fundo (arrastar um texto para fora não fecha). */
export const isBackdropClick = (downTarget, upTarget, overlay) => downTarget === overlay && upTarget === overlay;
