import { useEffect, useState } from 'react';
import { fetchQueryOnce, useSharedDocument } from './dataCache';
import {
    WEEKLY_SHIFT_STATS_COLLECTION,
    WEEKLY_SHIFT_STATS_DOC,
    WEEKLY_SHIFT_STATS_WINDOW
} from '../utils/weeklyShiftStats';
import { buildWeekCatalog, groupEvalsByWeek } from '../utils/weeklyPeriods';

/**
 * Avaliações semanais por período (FinOps).
 *
 * Em vez de ler as N mais recentes da coleção inteira (o que cortava o histórico antigo sem aviso), as telas:
 * 1. leem o catálogo de semanas guardado em system_settings/weekly_shift_stats (1 leitura, sem dados individuais);
 * 2. pedem só as semanas que a tela mostra, uma consulta por semana (`date in [formatos da data]`, sem índice
 *    composto). Cada semana fica em cache: abrir outra tela que precisa da mesma semana não lê de novo.
 */

// Semanas lançadas não mudam durante a navegação; um cache curto basta (e é limpo ao lançar/editar).
export const WEEK_CACHE_MS = 10 * 60 * 1000;

/** Lê do servidor as avaliações de uma semana do catálogo ({ dates: ['07/12/2026', '2026-12-07'] }). */
export const fetchWeekEvals = (week, maxAgeMs = WEEK_CACHE_MS) => {
    if (!week?.dates?.length) return Promise.resolve([]);
    return fetchQueryOnce('weekly_evaluations', { where: [['date', 'in', week.dates]] }, maxAgeMs);
};

/**
 * Catálogo das semanas existentes, da mais recente para a mais antiga.
 * Reserva: enquanto o documento de totais ainda não tem `weeks`, deriva o catálogo das 400 mais recentes
 * (comportamento antigo; só a liderança consegue ler).
 */
export const useWeeklyCatalog = () => {
    const { data, loading } = useSharedDocument(WEEKLY_SHIFT_STATS_COLLECTION, WEEKLY_SHIFT_STATS_DOC);
    const [legacyWeeks, setLegacyWeeks] = useState(null);
    const hasWeeks = Boolean(data?.weeks && Object.keys(data.weeks).length > 0);

    useEffect(() => {
        if (loading || hasWeeks) return undefined;
        let alive = true;
        fetchQueryOnce('weekly_evaluations', { limitCount: WEEKLY_SHIFT_STATS_WINDOW }, WEEK_CACHE_MS).then((items) => {
            if (!alive) return;
            const weeks = {};
            Object.entries(groupEvalsByWeek(items)).forEach(([key, list]) => { weeks[key] = { n: list.length }; });
            setLegacyWeeks(weeks);
        });
        return () => { alive = false; };
    }, [loading, hasWeeks]);

    const source = hasWeeks ? data.weeks : legacyWeeks;
    const [catalog, setCatalog] = useState([]);
    const sourceKey = source ? Object.keys(source).sort().join('|') : null;
    useEffect(() => {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setCatalog(source ? buildWeekCatalog(source) : []);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [sourceKey]);

    return { catalog, loading: loading || (!hasWeeks && legacyWeeks === null), fromTotals: hasWeeks };
};

/**
 * Avaliações das semanas pedidas (itens do catálogo). Ao pedir mais semanas, mantém as já carregadas na tela
 * enquanto as novas chegam (`loading` fica true só nesse intervalo).
 */
const NO_EVALS = [];

export const useWeekEvals = (weeks) => {
    const key = (weeks || []).map((w) => w.key).join('|');
    const [state, setState] = useState({ key: null, evals: [] });

    useEffect(() => {
        let alive = true;
        const list = weeks || [];
        if (list.length === 0) return undefined;
        Promise.all(list.map((w) => fetchWeekEvals(w))).then((parts) => {
            if (alive) setState({ key, evals: parts.flat() });
        });
        return () => { alive = false; };
        // A lista de semanas é identificada pela `key`: um array novo com as mesmas semanas não refaz a leitura
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [key]);

    // Sem semanas pedidas (catálogo ainda vazio): nada a ler
    if (!key) return { evals: NO_EVALS, loading: false };
    return { evals: state.evals, loading: state.key !== key };
};
