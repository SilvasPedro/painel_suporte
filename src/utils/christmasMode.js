// Tema de Natal: neve caindo, acúmulo leve no rodapé e flocos nos efeitos de hover.
// É independente do tema claro/morno/escuro. A escolha fica no localStorage; sem escolha,
// o tema liga sozinho só na temporada (1º de dezembro a 6 de janeiro).
export const CHRISTMAS_STORAGE_KEY = 'hubdesk_christmas';

export function isChristmasSeason(date = new Date()) {
    const month = date.getMonth(); // 0 = janeiro
    return month === 11 || (month === 0 && date.getDate() <= 6);
}

export function readSavedChristmas(date = new Date()) {
    try {
        const saved = localStorage.getItem(CHRISTMAS_STORAGE_KEY);
        if (saved === 'on') return true;
        if (saved === 'off') return false;
    } catch {
        // localStorage indisponível: cai na regra da temporada
    }
    return isChristmasSeason(date);
}

// Mini store (useSyncExternalStore): o canvas, o botão e o <html> compartilham o mesmo estado.
let enabled = typeof window === 'undefined' ? false : readSavedChristmas();
const listeners = new Set();

export const getChristmas = () => enabled;
export const subscribeChristmas = (fn) => {
    listeners.add(fn);
    return () => listeners.delete(fn);
};

export function applyChristmas(value, root = typeof document !== 'undefined' ? document.documentElement : null) {
    if (!root) return;
    if (value) root.setAttribute('data-christmas', 'on');
    else root.removeAttribute('data-christmas');
}

export function setChristmas(value) {
    enabled = !!value;
    applyChristmas(enabled);
    try {
        localStorage.setItem(CHRISTMAS_STORAGE_KEY, enabled ? 'on' : 'off');
    } catch {
        // Ignora erro ao salvar
    }
    listeners.forEach((fn) => fn());
}

// ---------------------------------------------------------------------------
// Acúmulo de neve: altura da neve por coluna (px), com limite e suavização.
// ---------------------------------------------------------------------------
export const PILE_STEP = 6; // largura de cada coluna em px
export const PILE_MAX = 14; // altura máxima do acúmulo em px

export const createPile = (width) => new Float32Array(Math.max(2, Math.ceil(width / PILE_STEP) + 1));

// Soma um pouco de neve na coluna do ponto x e espalha nos vizinhos, sem passar do teto.
export function addSnow(pile, x, amount = 0.05, max = PILE_MAX) {
    const i = Math.min(pile.length - 1, Math.max(0, Math.round(x / PILE_STEP)));
    for (let d = -2; d <= 2; d++) {
        const j = i + d;
        if (j < 0 || j >= pile.length) continue;
        const share = amount * (d === 0 ? 1 : d === 1 || d === -1 ? 0.55 : 0.25);
        pile[j] = Math.min(max, pile[j] + share);
    }
}

// Alisa os degraus entre colunas vizinhas para o acúmulo parecer um monte e não barras.
export function smoothPile(pile) {
    for (let i = 1; i < pile.length - 1; i++) {
        pile[i] = pile[i] * 0.6 + (pile[i - 1] + pile[i + 1]) * 0.2;
    }
}
