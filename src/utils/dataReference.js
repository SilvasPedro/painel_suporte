import { weekTime, normalizeWeekDate } from './weeklyPeriods';

/**
 * Datas de referência mostradas em Meu Desempenho: de quando são os números exibidos
 * e quando foram lançados no sistema.
 */

const pad2 = (n) => String(n).padStart(2, '0');

/** Converte Timestamp do Firestore, Date, milissegundos ou texto (DD/MM/AAAA, AAAA-MM-DD, ISO) em Date; null se inválido. */
export const toDateValue = (value) => {
    if (value === null || value === undefined || value === '') return null;
    if (typeof value?.toDate === 'function') return toDateValue(value.toDate());
    if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value;
    if (typeof value === 'number') return toDateValue(new Date(value));
    if (typeof value === 'object' && typeof value.seconds === 'number') return toDateValue(new Date(value.seconds * 1000));
    if (typeof value === 'string') {
        const time = weekTime(value);
        if (time && !value.includes('T')) return new Date(time);
        const parsed = new Date(value);
        return Number.isNaN(parsed.getTime()) ? null : parsed;
    }
    return null;
};

/** "07/12/2026" ou '' se não reconhecer. */
export const formatDateBR = (value) => {
    const d = toDateValue(value);
    return d ? `${pad2(d.getDate())}/${pad2(d.getMonth() + 1)}/${d.getFullYear()}` : '';
};

/** "07/12/2026 às 14:30" ou '' se não reconhecer. */
export const formatDateTimeBR = (value) => {
    const d = toDateValue(value);
    return d ? `${formatDateBR(d)} às ${pad2(d.getHours())}:${pad2(d.getMinutes())}` : '';
};

/**
 * Das avaliações semanais da pessoa: a semana mais recente lançada (campo `date`)
 * e quando o último lançamento foi gravado (`updatedAt` ou `createdAt`).
 */
export const summarizeWeeklyReference = (evals) => {
    let weekDate = '';
    let weekMs = 0;
    let launchedMs = 0;
    (evals || []).forEach((e) => {
        const t = weekTime(e?.date);
        if (t > weekMs) { weekMs = t; weekDate = normalizeWeekDate(e.date); }
        const l = toDateValue(e?.updatedAt || e?.createdAt);
        if (l && l.getTime() > launchedMs) launchedMs = l.getTime();
    });
    return {
        count: (evals || []).length,
        weekDate,
        launchedAt: launchedMs ? new Date(launchedMs) : null
    };
};
