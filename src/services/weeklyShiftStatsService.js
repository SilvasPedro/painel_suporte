import { doc, setDoc } from 'firebase/firestore';
import { db } from './firebase';
import { fetchQueryOnce } from './dataCache';
import {
    computeWeeklyShiftStats,
    WEEKLY_SHIFT_STATS_COLLECTION,
    WEEKLY_SHIFT_STATS_DOC,
    WEEKLY_SHIFT_STATS_WINDOW
} from '../utils/weeklyShiftStats';

/**
 * Recalcula e grava os totais por turno (system_settings/weekly_shift_stats).
 * Só funciona para quem lê todas as avaliações (Supervisor/Líder); chamar depois de lançar, editar ou apagar
 * avaliações semanais. Falhas não interrompem quem chamou.
 */
export const refreshWeeklyShiftStats = async () => {
    try {
        const [evals, collaborators] = await Promise.all([
            fetchQueryOnce('weekly_evaluations', { limitCount: WEEKLY_SHIFT_STATS_WINDOW }, 0),
            fetchQueryOnce('collaborators', {}, 0)
        ]);
        // fetchQueryOnce devolve [] em erro: não sobrescreve os totais com uma leitura que falhou
        if (!evals.length || !collaborators.length) return null;
        const stats = computeWeeklyShiftStats(evals, collaborators);
        await setDoc(doc(db, WEEKLY_SHIFT_STATS_COLLECTION, WEEKLY_SHIFT_STATS_DOC), { ...stats, updatedAt: new Date() });
        return stats;
    } catch (err) {
        console.warn('Não foi possível atualizar as médias por turno (weekly_shift_stats):', err);
        return null;
    }
};
