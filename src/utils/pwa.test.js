import { describe, it, expect, beforeEach, vi } from 'vitest';
import { isIos, wasInstallDismissedRecently, dismissInstallPrompt, INSTALL_DISMISS_DAYS } from './pwa';

describe('pwa', () => {
    beforeEach(() => {
        const store = new Map();
        vi.stubGlobal('localStorage', {
            getItem: (k) => (store.has(k) ? store.get(k) : null),
            setItem: (k, v) => store.set(k, String(v))
        });
    });

    it('reconhece iPhone e iPad, não Android', () => {
        expect(isIos('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)')).toBe(true);
        expect(isIos('Mozilla/5.0 (iPad; CPU OS 17_0 like Mac OS X)')).toBe(true);
        expect(isIos('Mozilla/5.0 (Linux; Android 14; Pixel 8)')).toBe(false);
    });

    it('lembra do aviso dispensado por 14 dias', () => {
        const now = Date.UTC(2026, 11, 16);
        expect(wasInstallDismissedRecently(now)).toBe(false);
        dismissInstallPrompt(now);
        expect(wasInstallDismissedRecently(now + 86400000)).toBe(true);
        expect(wasInstallDismissedRecently(now + (INSTALL_DISMISS_DAYS + 1) * 86400000)).toBe(false);
    });
});
