/**
 * Rascunhos de formulário guardados no navegador (localStorage).
 *
 * Regras de privacidade:
 * - a chave leva o uid de quem está logado: outra pessoa na mesma máquina nunca vê o rascunho de quem saiu;
 * - ao sair da conta todos os rascunhos são apagados (clearAllDrafts, chamado pelo AuthContext);
 * - rascunhos expiram em 7 dias e têm limite de tamanho;
 * - só entram textos e escolhas do formulário: anexos e arquivos nunca são guardados.
 */

const PREFIX = 'hubdesk:draft:v1:';
export const DRAFT_TTL_MS = 7 * 24 * 60 * 60 * 1000;
export const DRAFT_MAX_CHARS = 200 * 1024;

const defaultStore = () => {
    try {
        return typeof globalThis !== 'undefined' && globalThis.localStorage ? globalThis.localStorage : null;
    } catch {
        return null;
    }
};

/** Formulários com rascunho cujo apagamento acontece fora do próprio formulário (no pai, após gravar). */
export const DRAFT_FORMS = {
    auditNew: { formId: 'audit-qa', scope: 'new' }
};

/** Chave do rascunho; '' se faltar quem está logado ou o formulário (nesse caso nada é guardado). */
export const draftKey = (uid, formId, scope = '') => {
    if (!uid || !formId) return '';
    return `${PREFIX}${uid}:${formId}${scope ? `:${scope}` : ''}`;
};

/** Texto estável para comparar valores (ordena as chaves dos objetos). */
const stable = (value) => JSON.stringify(value, (_k, v) => {
    if (v && typeof v === 'object' && !Array.isArray(v)) {
        return Object.keys(v).sort().reduce((acc, k) => { acc[k] = v[k]; return acc; }, {});
    }
    return v;
});

/** O formulário mudou em relação ao estado inicial? */
export const isDraftDirty = (values, baseline) => stable(values ?? null) !== stable(baseline ?? null);

/** Grava o rascunho. Devolve false se não gravou (sem chave, sem storage, grande demais ou cheio). */
export const saveDraft = (key, values, store = defaultStore(), now = Date.now()) => {
    if (!key || !store) return false;
    try {
        const text = JSON.stringify({ v: 1, savedAt: now, values });
        if (text.length > DRAFT_MAX_CHARS) return false;
        store.setItem(key, text);
        return true;
    } catch {
        return false;
    }
};

export const clearDraft = (key, store = defaultStore()) => {
    if (!key || !store) return;
    try { store.removeItem(key); } catch { /* storage indisponível: nada a apagar */ }
};

/** Lê o rascunho. Expirado ou corrompido é apagado e devolve null. */
export const loadDraft = (key, store = defaultStore(), now = Date.now()) => {
    if (!key || !store) return null;
    try {
        const raw = store.getItem(key);
        if (!raw) return null;
        const data = JSON.parse(raw);
        const savedAt = Number(data?.savedAt);
        if (data?.v !== 1 || !Number.isFinite(savedAt) || !data.values || typeof data.values !== 'object' || now - savedAt > DRAFT_TTL_MS) {
            store.removeItem(key);
            return null;
        }
        return { values: data.values, savedAt };
    } catch {
        try { store.removeItem(key); } catch { /* ignora */ }
        return null;
    }
};

const allDraftKeys = (store) => {
    const keys = [];
    for (let i = 0; i < store.length; i += 1) {
        const k = store.key(i);
        if (k && k.startsWith(PREFIX)) keys.push(k);
    }
    return keys;
};

/** Apaga todos os rascunhos deste navegador (ao sair da conta). */
export const clearAllDrafts = (store = defaultStore()) => {
    if (!store) return;
    try { allDraftKeys(store).forEach((k) => store.removeItem(k)); } catch { /* ignora */ }
};

/** Remove os rascunhos vencidos (ao entrar). */
export const pruneExpiredDrafts = (store = defaultStore(), now = Date.now()) => {
    if (!store) return;
    try { allDraftKeys(store).forEach((k) => { loadDraft(k, store, now); }); } catch { /* ignora */ }
};

/** "17/12 14:32" */
export const formatDraftTime = (ms) => {
    const d = new Date(ms);
    if (Number.isNaN(d.getTime())) return '';
    const p = (n) => String(n).padStart(2, '0');
    return `${p(d.getDate())}/${p(d.getMonth() + 1)} ${p(d.getHours())}:${p(d.getMinutes())}`;
};
