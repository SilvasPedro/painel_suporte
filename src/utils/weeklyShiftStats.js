import { normalizeShift, isShift } from './shifts';
import { calculatePerformanceScore } from './scoringCalculations';

/**
 * Médias da equipe por turno, sem dados individuais.
 *
 * As avaliações semanais são privadas (firestore.rules): o Operacional só lê as próprias. Mas Meu Desempenho
 * (média do turno na última semana) e o emblema de Desempenho (média do turno) comparam a pessoa com a equipe.
 * Por isso a liderança grava só os totais agregados em system_settings/weekly_shift_stats ao lançar as métricas,
 * e quem não lê a coleção inteira usa esses totais.
 */
export const WEEKLY_SHIFT_STATS_COLLECTION = 'system_settings';
export const WEEKLY_SHIFT_STATS_DOC = 'weekly_shift_stats';
// Mesma janela que as telas usam ao ler a coleção (limite padrão do dataCache, mais recentes primeiro)
export const WEEKLY_SHIFT_STATS_WINDOW = 400;

export const getEvalPoints = (ev) => {
    if (ev?.pontuacao !== undefined && ev?.pontuacao !== null && ev?.pontuacao !== '') {
        return Number(ev.pontuacao) || 0;
    }
    return calculatePerformanceScore(ev || {});
};

const parseBrDate = (value) => {
    const parts = String(value || '').split('/');
    if (parts.length !== 3) return 0;
    const t = new Date(Number(parts[2]), Number(parts[1]) - 1, Number(parts[0])).getTime();
    return Number.isFinite(t) ? t : 0;
};

const add = (bucket, key, value) => {
    if (!bucket[key]) bucket[key] = { sum: 0, count: 0 };
    bucket[key].sum += value;
    bucket[key].count += 1;
};

/**
 * Calcula os totais por turno a partir das avaliações (só a liderança consegue ler todas).
 * - byShift: soma e quantidade de avaliações por turno (regra do emblema de Desempenho)
 * - latestWeek: semana mais recente, separando Encerramento dos demais (card "média do turno" de Meu Desempenho)
 */
export const computeWeeklyShiftStats = (evals = [], collaborators = []) => {
    const colabShift = {};
    (collaborators || []).forEach(c => {
        const raw = c?.shift || c?.turno;
        if (c?.id) colabShift[String(c.id).toLowerCase()] = raw;
        if (c?.uid) colabShift[String(c.uid).toLowerCase()] = raw;
        if (c?.firestoreId) colabShift[String(c.firestoreId).toLowerCase()] = raw;
        if (c?.name) colabShift[c.name.trim().toLowerCase()] = raw;
    });
    const lookup = (ev) => {
        const id = String(ev.colabId || ev.collaboratorId || '').trim().toLowerCase();
        const name = String(ev.name || ev.colabName || '').trim().toLowerCase();
        if (id && id in colabShift) return { found: true, raw: colabShift[id] };
        if (name && name in colabShift) return { found: true, raw: colabShift[name] };
        return { found: false, raw: undefined };
    };

    const byShift = {};
    let latestDate = '';
    let latestTime = -1;

    (evals || []).forEach(ev => {
        if (!ev) return;
        const pts = getEvalPoints(ev);
        // Emblema: turno gravado na avaliação; sem ele, o turno do cadastro
        let shiftKey = null;
        if (ev.shift) shiftKey = normalizeShift(ev.shift);
        else {
            const hit = lookup(ev);
            if (hit.found) shiftKey = normalizeShift(hit.raw);
        }
        if (shiftKey) add(byShift, shiftKey, pts);

        const t = parseBrDate(ev.date);
        if (ev.date && t > latestTime) {
            latestTime = t;
            latestDate = ev.date;
        }
    });

    const latestWeek = { date: latestDate, day: { sum: 0, count: 0 }, night: { sum: 0, count: 0 } };
    if (latestDate) {
        (evals || []).filter(ev => ev && ev.date === latestDate).forEach(ev => {
            // Meu Desempenho: turno atual do cadastro; Encerramento tem média própria
            const hit = lookup(ev);
            const night = isShift(hit.raw, 'Encerramento');
            const group = night ? latestWeek.night : latestWeek.day;
            group.sum += Number(ev.pontuacao ?? 0) || 0;
            group.count += 1;
        });
    }

    return { byShift, latestWeek, evalCount: (evals || []).length };
};

/** Média do turno (emblema de Desempenho) a partir dos totais gravados; null se não houver dados. */
export const shiftAverageFromStats = (stats, shift) => {
    const bucket = stats?.byShift?.[normalizeShift(shift)];
    return bucket && bucket.count > 0 ? bucket.sum / bucket.count : null;
};

/** Média do turno na semana mais recente (Meu Desempenho); 0 se não houver dados. */
export const latestWeekAverageFromStats = (stats, isNight) => {
    const g = isNight ? stats?.latestWeek?.night : stats?.latestWeek?.day;
    return g && g.count > 0 ? Math.round(g.sum / g.count) : 0;
};
