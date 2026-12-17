import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db } from './firebase';
import { fetchQueryOnce, invalidateCollectionCache } from './dataCache';
import { fetchWeekEvals } from './weeklyEvaluations';
import {
    buildWeekBucket,
    combineWeekBuckets,
    computeWeeklyShiftStats,
    WEEKLY_SHIFT_STATS_COLLECTION,
    WEEKLY_SHIFT_STATS_DOC
} from '../utils/weeklyShiftStats';
import { dateVariants, weekKeyOf } from '../utils/weeklyPeriods';

const COLLABORATORS_CACHE_MS = 15 * 60 * 1000;

/**
 * Atualiza os totais guardados em system_settings/weekly_shift_stats (médias por turno e catálogo de semanas).
 * Só funciona para quem lê todas as avaliações (Supervisor/Líder); chamar depois de lançar, editar ou apagar
 * avaliações semanais. Falhas não interrompem quem chamou.
 *
 * - Com `dates` (as datas das semanas mexidas) e o catálogo já gravado: lê só essas semanas (cerca de 20 leituras)
 *   e recalcula só os totais delas.
 * - Sem `dates`, ou sem catálogo gravado: reconstrói tudo lendo a coleção inteira (uma vez).
 */
export const refreshWeeklyShiftStats = async ({ dates } = {}) => {
    try {
        const statsRef = doc(db, WEEKLY_SHIFT_STATS_COLLECTION, WEEKLY_SHIFT_STATS_DOC);
        const collaborators = await fetchQueryOnce('collaborators', {}, COLLABORATORS_CACHE_MS);
        // fetchQueryOnce devolve [] em erro: não sobrescreve os totais com uma leitura que falhou
        if (!collaborators.length) return null;

        const touched = [...new Set((dates || []).map(weekKeyOf).filter(Boolean))];
        let stats = null;

        if (touched.length > 0) {
            const current = await getDoc(statsRef);
            const weeks = current.exists() ? current.data().weeks : null;
            if (weeks && Object.keys(weeks).length > 0) {
                const next = { ...weeks };
                for (const key of touched) {
                    const evals = await fetchWeekEvals({ dates: dateVariants(key) }, 0);
                    if (evals.length > 0) next[key] = buildWeekBucket(evals, collaborators);
                    else delete next[key];
                }
                stats = { ...combineWeekBuckets(next), weeks: next };
            }
        }

        if (!stats) {
            const evals = await fetchQueryOnce('weekly_evaluations', {}, 0);
            if (!evals.length) return null;
            stats = computeWeeklyShiftStats(evals, collaborators);
        }

        await setDoc(statsRef, { ...stats, updatedAt: new Date() });
        // As telas guardam as semanas lidas por alguns minutos: descarta para a próxima abertura ler o dado novo
        invalidateCollectionCache('weekly_evaluations');
        return stats;
    } catch (err) {
        console.warn('Não foi possível atualizar as médias por turno (weekly_shift_stats):', err);
        return null;
    }
};

