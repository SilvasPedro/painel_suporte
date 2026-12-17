import { weekKeyOf } from './weeklyPeriods';

/**
 * Avaliação semanal sem duplicar (um registro por colaborador e semana).
 *
 * O ID do documento passa a ser "colabId_AAAA-MM-DD": lançar de novo a mesma semana cai no mesmo documento em vez
 * de criar outro. Avaliações antigas têm ID aleatório; por isso o lançamento também consulta o que já existe na data
 * (nos dois formatos em que a data pode estar gravada) e regrava o documento encontrado, qualquer que seja o ID.
 */

/** ID determinístico da avaliação; '' se faltar colaborador ou a data não for reconhecida. */
export const weeklyEvalId = (colabId, date) => {
    const key = weekKeyOf(date);
    return colabId && key ? `${colabId}_${key}` : '';
};

/** Agrupa as avaliações já lançadas por colaborador: { colabId: [avaliação, ...] } (mais antiga primeiro). */
export const indexEvalsByColab = (evals) => {
    const map = {};
    (evals || []).forEach((ev) => {
        if (!ev?.colabId) return;
        (map[ev.colabId] = map[ev.colabId] || []).push(ev);
    });
    const ms = (ev) => {
        const c = ev?.createdAt;
        if (c?.toMillis) return c.toMillis();
        if (c?.seconds) return c.seconds * 1000;
        const t = c ? new Date(c).getTime() : 0;
        return Number.isFinite(t) ? t : 0;
    };
    Object.values(map).forEach((list) => list.sort((a, b) => ms(a) - ms(b)));
    return map;
};

/** Colaboradores prontos para lançar que já têm avaliação nesta data. */
export const findConflicts = (readyColabs, existingEvals) => {
    const byColab = indexEvalsByColab(existingEvals);
    return (readyColabs || [])
        .filter((c) => byColab[c.id]?.length)
        .map((c) => ({ colab: c, existing: byColab[c.id] }));
};

/**
 * Monta o que gravar. `mode` decide o que fazer com quem já tem avaliação na data:
 * - 'skip': não grava de novo;
 * - 'replace': corrige o registro existente (mantém o ID e a data de criação; o mais antigo se houver repetidos).
 * Quem não tem avaliação cria o documento de ID determinístico.
 * Devolve { creates: [{ colab, id }], replaces: [{ colab, id, existing }], skipped: [colab] }.
 */
export const planWeeklyWrites = (readyColabs, existingEvals, date, mode) => {
    const byColab = indexEvalsByColab(existingEvals);
    const plan = { creates: [], replaces: [], skipped: [] };
    (readyColabs || []).forEach((colab) => {
        const found = byColab[colab.id];
        if (!found?.length) {
            plan.creates.push({ colab, id: weeklyEvalId(colab.id, date) });
        } else if (mode === 'replace') {
            plan.replaces.push({ colab, id: found[0].id, existing: found[0] });
        } else {
            plan.skipped.push(colab);
        }
    });
    return plan;
};
