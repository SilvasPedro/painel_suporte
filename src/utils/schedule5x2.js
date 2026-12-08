/**
 * Escala 5x2 (5 dias de trabalho, 2 de folga por semana), valendo a partir de 14/12/2026 (segunda-feira).
 * Cada colaborador guarda os dias da semana de folga (0 = domingo ... 6 = sábado).
 */

export const SCHEDULE_5X2_COLLECTION = 'schedule_5x2';
export const SCHEDULE_5X2_DOC = 'config';
export const SCHEDULE_5X2_START = '2026-12-14';

/** Ordem de exibição: começa na segunda. */
export const WEEK_DAYS_5X2 = [
    { id: 1, short: 'Seg', label: 'Segunda' },
    { id: 2, short: 'Ter', label: 'Terça' },
    { id: 3, short: 'Qua', label: 'Quarta' },
    { id: 4, short: 'Qui', label: 'Quinta' },
    { id: 5, short: 'Sex', label: 'Sexta' },
    { id: 6, short: 'Sáb', label: 'Sábado' },
    { id: 0, short: 'Dom', label: 'Domingo' }
];

export const OFF_DAYS_PER_WEEK = 2;

/** Dias de folga válidos (0 a 6), sem repetição e em ordem. */
export const normalizeOffDays = (days) => {
    const set = new Set((Array.isArray(days) ? days : []).map(Number).filter((d) => Number.isInteger(d) && d >= 0 && d <= 6));
    return [...set].sort((a, b) => a - b);
};

/** Liga ou desliga a folga num dia da semana. */
export const toggleOffDay = (days, day) => {
    const current = normalizeOffDays(days);
    return normalizeOffDays(current.includes(day) ? current.filter((d) => d !== day) : [...current, day]);
};

/** 'empty' (nada escolhido), 'incomplete' (faltam folgas), 'ok' (2 folgas) ou 'excess' (mais de 2). */
export const getRowStatus = (days) => {
    const n = normalizeOffDays(days).length;
    if (n === 0) return 'empty';
    if (n < OFF_DAYS_PER_WEEK) return 'incomplete';
    return n === OFF_DAYS_PER_WEEK ? 'ok' : 'excess';
};

/** Só grava colaboradores com ao menos uma folga escolhida, com os campos essenciais. */
export const buildAssignments = (rows = {}) => {
    const out = {};
    Object.entries(rows).forEach(([id, row]) => {
        const offDays = normalizeOffDays(row?.offDays);
        if (!id || offDays.length === 0) return;
        out[id] = { name: String(row?.name || ''), shift: String(row?.shift || ''), offDays };
    });
    return out;
};
