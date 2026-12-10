/**
 * Regras do PWA (instalação no celular): detecta se o app já está instalado, se o aparelho é iOS
 * (que não tem o evento de instalação e precisa de instrução manual) e lembra quando o aviso foi dispensado.
 */

const DISMISS_KEY = 'hubdesk_install_dismissed_at';
export const INSTALL_DISMISS_DAYS = 14;

/** Aberto como app instalado (tela cheia), no Android/desktop ou no iOS. */
export const isStandalone = () => {
    if (typeof window === 'undefined') return false;
    return Boolean(window.matchMedia?.('(display-mode: standalone)').matches || window.navigator.standalone === true);
};

export const isIos = (ua = typeof navigator !== 'undefined' ? navigator.userAgent : '') => /iphone|ipad|ipod/i.test(ua);

/** Celular ou tablet pequeno (o aviso de instalação não aparece no desktop). */
export const isMobileViewport = () => typeof window !== 'undefined' && window.matchMedia?.('(max-width: 1023px)').matches;

export const wasInstallDismissedRecently = (now = Date.now()) => {
    try {
        const at = Number(localStorage.getItem(DISMISS_KEY) || 0);
        return at > 0 && now - at < INSTALL_DISMISS_DAYS * 86400000;
    } catch { return false; }
};

export const dismissInstallPrompt = (now = Date.now()) => {
    try { localStorage.setItem(DISMISS_KEY, String(now)); } catch { /* sem acesso ao armazenamento */ }
};
