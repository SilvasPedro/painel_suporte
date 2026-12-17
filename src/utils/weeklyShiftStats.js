import { normalizeShift, isShift } from './shifts';
import { calculatePerformanceScore } from './scoringCalculations';
import { groupEvalsByWeek, normalizeWeekDate } from './weeklyPeriods';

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
// Janela antiga (400 mais recentes). Só serve de reserva enquanto o documento não tem o catálogo `weeks`.
export const WEEKLY_SHIFT_STATS_WINDOW = 400;

export const getEvalPoints = (ev) => {
    if (ev?.pontuacao !== undefined && ev?.pontuacao !== null && ev?.pontuacao !== '') {
        return Number(ev.pontuacao) || 0;
    }
    return calculatePerformanceScore(ev || {});
};

const add = (bucket, key, value) => {
    if (!bucket[key]) bucket[key] = { sum: 0, count: 0 };
    bucket[key].sum += value;
    bucket[key].count += 1;
};

const emptyGroup = () => ({ sum: 0, count: 0 });

// Procura o turno de cadastro de uma avaliação (por id, uid ou nome)
const makeShiftLookup = (collaborators = []) => {
    const colabShift = {};
    (collaborators || []).forEach(c => {
        const raw = c?.shift || c?.turno;
        if (c?.id) colabShift[String(c.id).toLowerCase()] = raw;
        if (c?.uid) colabShift[String(c.uid).toLowerCase()] = raw;
        if (c?.firestoreId) colabShift[String(c.firestoreId).toLowerCase()] = raw;
        if (c?.name) colabShift[c.name.trim().toLowerCase()] = raw;
    });
    return (ev) => {
        const id = String(ev.colabId || ev.collaboratorId || '').trim().toLowerCase();
        const name = String(ev.name || ev.colabName || '').trim().toLowerCase();
        if (id && id in colabShift) return { found: true, raw: colabShift[id] };
        if (name && name in colabShift) return { found: true, raw: colabShift[name] };
        return { found: false, raw: undefined };
    };
};

/**
 * Totais de UMA semana (todas as avaliações com a mesma data):
 * - byShift: soma e quantidade por turno (regra do emblema de Desempenho)
 * - day / night: soma e quantidade da semana, separando Encerramento dos demais (card "média do turno")
 * É a unidade guardada em `weeks[chaveISO]`: ao lançar ou editar uma semana, só ela é recalculada.
 */
export const buildWeekBucket = (evals = [], collaborators = []) => {
    const lookup = makeShiftLookup(collaborators);
    const bucket = { n: 0, byShift: {}, day: emptyGroup(), night: emptyGroup() };

    (evals || []).forEach(ev => {
        if (!ev) return;
        bucket.n += 1;
        const pts = getEvalPoints(ev);
        // Emblema: turno gravado na avaliação; sem ele, o turno do cadastro
        let shiftKey = null;
        if (ev.shift) shiftKey = normalizeShift(ev.shift);
        else {
            const hit = lookup(ev);
            if (hit.found) shiftKey = normalizeShift(hit.raw);
        }
        if (shiftKey) add(bucket.byShift, shiftKey, pts);

        // Meu Desempenho: turno atual do cadastro; Encerramento tem média própria
        const night = isShift(lookup(ev).raw, 'Encerramento');
        const group = night ? bucket.night : bucket.day;
        group.sum += Number(ev.pontuacao ?? 0) || 0;
        group.count += 1;
    });

    return bucket;
};

/** Junta os totais por semana nos totais gerais (byShift de todo o histórico e a semana mais recente). */
export const combineWeekBuckets = (weeks = {}) => {
    const byShift = {};
    let evalCount = 0;
    let latestKey = '';

    Object.entries(weeks || {}).forEach(([key, bucket]) => {
        if (!bucket || !(bucket.n > 0)) return;
        evalCount += bucket.n;
        Object.entries(bucket.byShift || {}).forEach(([shift, g]) => {
            if (!byShift[shift]) byShift[shift] = { sum: 0, count: 0 };
            byShift[shift].sum += Number(g.sum) || 0;
            byShift[shift].count += Number(g.count) || 0;
        });
        if (key > latestKey) latestKey = key;
    });

    const latest = latestKey ? weeks[latestKey] : null;
    const latestWeek = {
        date: latestKey ? normalizeWeekDate(latestKey) : '',
        day: latest ? { ...emptyGroup(), ...latest.day } : emptyGroup(),
        night: latest ? { ...emptyGroup(), ...latest.night } : emptyGroup()
    };

    return { byShift, latestWeek, evalCount };
};

/**
 * Calcula os totais a partir das avaliações (só a liderança consegue ler todas). Devolve também `weeks`,
 * o catálogo das semanas com seus totais, que as telas usam para saber que períodos existem sem ler as avaliações.
 */
export const computeWeeklyShiftStats = (evals = [], collaborators = []) => {
    const weeks = {};
    Object.entries(groupEvalsByWeek(evals)).forEach(([key, list]) => {
        weeks[key] = buildWeekBucket(list, collaborators);
    });
    return { ...combineWeekBuckets(weeks), weeks };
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
