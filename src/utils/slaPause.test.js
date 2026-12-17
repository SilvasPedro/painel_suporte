import { describe, it, expect } from 'vitest';
import { slaPauseFields, getSlaPausedTotalMs } from './slaPause';
import { calculateSlaStatus } from './ispHelpers';

const H = 3600 * 1000;

describe('pausa do SLA', () => {
    it('abre a pausa ao suspender e fecha somando ao voltar', () => {
        const t0 = Date.UTC(2026, 11, 10, 12);
        const open = slaPauseFields({ status: 'Em Andamento' }, 'Suspenso', t0);
        expect(open.slaPausedAt.getTime()).toBe(t0);
        const closed = slaPauseFields({ status: 'Suspenso', ...open }, 'Em Andamento', t0 + 5 * H);
        expect(closed).toEqual({ slaPausedAt: null, slaPausedMs: 5 * H });
        const again = slaPauseFields({ status: 'Suspenso', slaPausedAt: new Date(t0 + 10 * H), slaPausedMs: 5 * H }, 'Resolvido', t0 + 12 * H);
        expect(again.slaPausedMs).toBe(7 * H);
    });

    it('não mexe quando o status não envolve pausa', () => {
        expect(slaPauseFields({ status: 'Pendente' }, 'Em Andamento')).toEqual({});
        expect(slaPauseFields({ status: 'Suspenso', slaPausedAt: new Date() }, 'Suspenso')).toEqual({});
    });

    it('soma pausas anteriores e a em curso', () => {
        expect(getSlaPausedTotalMs({ slaPausedMs: 2 * H, slaPausedAt: new Date(1000) }, 1000 + 3 * H)).toBe(5 * H);
        expect(getSlaPausedTotalMs({})).toBe(0);
    });

    it('SLA congela enquanto suspenso e o prazo é empurrado ao retomar', () => {
        const now = Date.now();
        const base = { createdAt: new Date(now - 10 * H), slaHours: 48 };
        const running = calculateSlaStatus(base);
        expect(running.remainingHours).toBe(38);

        // suspenso há 6h (estava no relógio das 4h decorridas)
        const paused = calculateSlaStatus({ ...base, createdAt: new Date(now - 10 * H), status: 'Suspenso', slaPausedAt: new Date(now - 6 * H) });
        expect(paused.status).toBe('paused');
        expect(paused.remainingHours).toBe(44);
        expect(paused.remainingText).toMatch(/pausado/i);

        // retomou: ficou 6h parado, restam 44h
        const resumed = calculateSlaStatus({ ...base, status: 'Em Andamento', slaPausedMs: 6 * H });
        expect(resumed.status).not.toBe('paused');
        expect(resumed.remainingHours).toBe(44);
    });

    it('prazo já estourado fica estourado, mas pausado', () => {
        const now = Date.now();
        const s = calculateSlaStatus({ createdAt: new Date(now - 60 * H), slaHours: 48, status: 'Suspenso', slaPausedAt: new Date(now - 2 * H) });
        expect(s.status).toBe('paused');
        expect(s.remainingHours).toBe(-10);
        expect(s.remainingText).toMatch(/estourado/i);
    });

    it('resolvido continua resolvido', () => {
        expect(calculateSlaStatus({ status: 'Resolvido', createdAt: new Date() }).status).toBe('resolved');
    });
});
