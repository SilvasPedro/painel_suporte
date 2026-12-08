/**
 * Folga automática de domingo.
 *
 * Quem não está listado no plantão de um domingo folga naquele domingo, sem precisar lançar na Escala de Folgas.
 * O resultado é só calculado para exibição (nada disso é gravado em `day_off_schedules`): se a escala de plantão
 * mudar, a folga acompanha. Domingo sem ninguém no plantão ainda não foi montado, então não gera folga automática.
 */

const pad = (n) => String(n).padStart(2, '0');

export const toDateKey = (date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

/** Domingos (YYYY-MM-DD) do mês; `month` de 0 a 11. */
export const sundaysOfMonth = (year, month) => {
    const list = [];
    const date = new Date(year, month, 1);
    while (date.getDay() !== 0) date.setDate(date.getDate() + 1);
    while (date.getMonth() === month) {
        list.push(toDateKey(date));
        date.setDate(date.getDate() + 7);
    }
    return list;
};

/**
 * @param {{ year: number, month: number, sundayAssignments: Record<string, Array<{id: string}>>, collaborators: Array<{id: string}> }} params
 * @returns {Record<string, Array<object>>} domingo -> colaboradores em folga automática (com `auto: true`)
 */
export const deriveSundayDayOffs = ({ year, month, sundayAssignments = {}, collaborators = [] }) => {
    const result = {};
    sundaysOfMonth(year, month).forEach((key) => {
        const onDuty = Array.isArray(sundayAssignments?.[key]) ? sundayAssignments[key] : [];
        if (onDuty.length === 0) return;
        const dutyIds = new Set(onDuty.map((c) => String(c?.id)));
        const off = collaborators.filter((c) => c?.id && !dutyIds.has(String(c.id))).map((c) => ({ ...c, auto: true }));
        if (off.length) result[key] = off;
    });
    return result;
};

/** Junta as folgas lançadas à mão com as automáticas; se a pessoa já tem folga lançada no dia, vale a lançada. */
export const mergeAutoDayOffs = (schedule = {}, auto = {}) => {
    const merged = { ...schedule };
    Object.entries(auto).forEach(([key, list]) => {
        const manual = Array.isArray(merged[key]) ? merged[key] : [];
        const manualIds = new Set(manual.map((c) => String(c?.id)));
        merged[key] = [...manual, ...list.filter((c) => !manualIds.has(String(c.id)))];
    });
    return merged;
};

/**
 * Próxima folga automática de domingo de UMA pessoa: o primeiro domingo (de hoje em diante) em que o plantão
 * já foi montado e ela não está nele. `sundayAssignments` junta as datas de todos os meses; `isMe(colab)` diz
 * se um item do plantão é a própria pessoa. Devolve 'YYYY-MM-DD' ou null.
 */
export const nextAutoSundayOff = ({ sundayAssignments = {}, isMe, today = new Date() }) => {
    const start = toDateKey(today);
    return Object.keys(sundayAssignments)
        .filter((key) => /^\d{4}-\d{2}-\d{2}$/.test(key) && key >= start)
        .filter((key) => new Date(`${key}T00:00:00`).getDay() === 0)
        .sort()
        .find((key) => {
            const onDuty = sundayAssignments[key];
            return Array.isArray(onDuty) && onDuty.length > 0 && !onDuty.some((c) => isMe(c));
        }) || null;
};
