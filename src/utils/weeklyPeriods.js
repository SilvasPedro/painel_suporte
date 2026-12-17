/**
 * Períodos das avaliações semanais.
 *
 * As avaliações semanais têm o campo `date` como texto "DD/MM/YYYY" (alguns lançamentos antigos vieram como
 * "YYYY-MM-DD"). Texto nesse formato não ordena como data, então não dá para pedir "os últimos 3 meses" ao
 * Firestore. Em vez disso, o documento system_settings/weekly_shift_stats guarda um catálogo das semanas que
 * existem (chave ISO "YYYY-MM-DD" -> totais) e as telas pedem ao Firestore só as semanas que precisam,
 * com uma consulta de igualdade em `date` (sem índice composto).
 */

const BR_RE = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/;
const ISO_RE = /^(\d{4})-(\d{2})-(\d{2})/;

const pad2 = (n) => String(n).padStart(2, '0');

/** Quebra uma data (BR ou ISO) em { d, m, y } numéricos; null se não reconhecer. */
const splitDate = (value) => {
    const text = String(value ?? '').trim();
    let m = BR_RE.exec(text);
    if (m) return { d: Number(m[1]), m: Number(m[2]), y: Number(m[3]) };
    m = ISO_RE.exec(text);
    if (m) return { d: Number(m[3]), m: Number(m[2]), y: Number(m[1]) };
    return null;
};

/** "2026-12-07" (chave ordenável) ou '' se a data não for reconhecida. */
export const weekKeyOf = (value) => {
    const p = splitDate(value);
    return p ? `${p.y}-${pad2(p.m)}-${pad2(p.d)}` : '';
};

/** "07/12/2026" ou '' se a data não for reconhecida. */
export const normalizeWeekDate = (value) => {
    const p = splitDate(value);
    return p ? `${pad2(p.d)}/${pad2(p.m)}/${p.y}` : '';
};

/** Os dois formatos em que uma semana pode estar gravada (para o filtro `date in [...]`). */
export const dateVariants = (value) => {
    const key = weekKeyOf(value);
    if (!key) return [];
    return [normalizeWeekDate(key), key];
};

/** Meia-noite local da data, em milissegundos; 0 se não reconhecer. */
export const weekTime = (value) => {
    const p = splitDate(value);
    return p ? new Date(p.y, p.m - 1, p.d).getTime() : 0;
};

/** "12/2026" ou '' se a data não for reconhecida. */
export const monthOfWeek = (value) => {
    const p = splitDate(value);
    return p ? `${pad2(p.m)}/${p.y}` : '';
};

/**
 * Transforma o mapa `weeks` do documento de totais em uma lista de semanas, da mais recente para a mais antiga.
 * Cada item: { key, date, month, time, n, dates }, onde `dates` são os formatos aceitos na consulta.
 */
export const buildWeekCatalog = (weeksMap) => {
    const list = Object.entries(weeksMap || {})
        .map(([key, bucket]) => {
            const k = weekKeyOf(key);
            if (!k) return null;
            return {
                key: k,
                date: normalizeWeekDate(k),
                month: monthOfWeek(k),
                time: weekTime(k),
                n: Number(bucket?.n) || 0,
                dates: dateVariants(k)
            };
        })
        .filter(Boolean);
    list.sort((a, b) => b.time - a.time);
    return list;
};

/** Meses ("MM/YYYY") que existem no catálogo, do mais recente para o mais antigo. */
export const monthsOfCatalog = (catalog) => {
    const seen = [];
    (catalog || []).forEach((w) => { if (w.month && !seen.includes(w.month)) seen.push(w.month); });
    return seen;
};

/** As `count` semanas mais recentes. */
export const latestWeeks = (catalog, count) => (catalog || []).slice(0, Math.max(0, count));

/** Semanas dos `count` meses mais recentes. */
export const weeksOfLatestMonths = (catalog, count) => {
    const months = monthsOfCatalog(catalog).slice(0, Math.max(0, count));
    return (catalog || []).filter((w) => months.includes(w.month));
};

/** Semanas de um mês ("MM/YYYY"). */
export const weeksOfMonth = (catalog, month) => (catalog || []).filter((w) => w.month === month);

/** Semanas com a data exata ("DD/MM/YYYY" ou ISO). */
export const weeksOfDate = (catalog, date) => {
    const key = weekKeyOf(date);
    return (catalog || []).filter((w) => w.key === key);
};

/**
 * Semanas dentro dos últimos `days` dias, contados a partir da semana mais recente do catálogo
 * (mesma âncora que a Visão Geral usa). `days` 0 devolve tudo.
 */
export const weeksWithinDays = (catalog, days) => {
    const list = catalog || [];
    if (!days || list.length === 0) return list;
    const anchor = list[0].time;
    return list.filter((w) => w.time >= anchor - days * 86400000);
};

/** Reagrupa uma lista de avaliações pelo dia da semana normalizado (chave ISO). */
export const groupEvalsByWeek = (evals) => {
    const groups = {};
    (evals || []).forEach((ev) => {
        const key = weekKeyOf(ev?.date);
        if (!key) return;
        (groups[key] = groups[key] || []).push(ev);
    });
    return groups;
};
