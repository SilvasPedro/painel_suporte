/**
 * Pausa do SLA: enquanto uma tarefa está "Suspenso" o relógio do prazo para.
 * O chamado guarda `slaPausedAt` (início da pausa em curso) e `slaPausedMs` (soma das pausas já encerradas).
 * Ao voltar a andar, o prazo é empurrado exatamente pelo tempo em que ficou suspensa.
 */

export const SLA_PAUSE_STATUS = 'Suspenso';

const toMs = (v) => {
    if (v === null || v === undefined || v === '') return null;
    if (typeof v?.toMillis === 'function') return v.toMillis();
    if (typeof v?.seconds === 'number') return v.seconds * 1000;
    if (v instanceof Date) return v.getTime();
    if (typeof v === 'number') return v;
    const t = new Date(v).getTime();
    return Number.isNaN(t) ? null : t;
};

/** Início da pausa em curso (ms) ou null. */
export const getSlaPausedAt = (ticket) => toMs(ticket?.slaPausedAt);

/** Total de milissegundos de SLA parado: pausas encerradas + a pausa em curso (se houver). */
export const getSlaPausedTotalMs = (ticket, now = Date.now()) => {
    const closed = Math.max(0, Number(ticket?.slaPausedMs) || 0);
    const since = getSlaPausedAt(ticket);
    return closed + (since !== null ? Math.max(0, now - since) : 0);
};

/**
 * Campos a gravar junto da mudança de status para manter a pausa em dia.
 * Entrou em Suspenso: abre a pausa. Saiu de Suspenso (para qualquer status): fecha e soma. Senão: nada.
 */
export const slaPauseFields = (ticket, newStatus, now = Date.now()) => {
    const wasPaused = getSlaPausedAt(ticket) !== null;
    const willPause = newStatus === SLA_PAUSE_STATUS;
    if (willPause && !wasPaused) return { slaPausedAt: new Date(now) };
    if (!willPause && wasPaused) {
        return { slaPausedAt: null, slaPausedMs: getSlaPausedTotalMs(ticket, now) };
    }
    return {};
};
