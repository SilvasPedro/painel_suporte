import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { clearDraft, draftKey, isDraftDirty, loadDraft, saveDraft } from '../utils/draftStorage';

const SAVE_DELAY_MS = 500;

/**
 * Rascunho automático + aviso de saída para formulários longos.
 *
 * - Enquanto a pessoa digita, grava os valores no navegador (por usuário, veja utils/draftStorage).
 * - Ao abrir de novo, `pending` traz o rascunho encontrado; `restore()` aplica via `onRestore`, `dismiss()` apaga.
 * - `guardClose(fechar)` devolve a função de fechar: se há alterações, abre o aviso (`dialogProps` para o
 *   <DraftCloseDialog>) em vez de fechar direto.
 * - Com alterações não salvas, o navegador avisa antes de fechar/recarregar a aba (e o rascunho é gravado na hora).
 * - Voltar ao estado inicial apaga o rascunho. Depois de salvar de verdade, chame `clear()`.
 *
 * `values` e `baseline` devem conter só textos e escolhas (nunca anexos ou arquivos).
 * `busy` pausa a gravação enquanto o formulário está sendo enviado.
 */
export const useFormDraft = ({ uid, formId, scope = '', enabled = true, values, baseline, extraDirty = false, busy = false, onRestore }) => {
    const key = enabled ? draftKey(uid, formId, scope) : '';
    const dirty = Boolean(key) && (extraDirty || isDraftDirty(values, baseline));
    const valuesJson = useMemo(() => JSON.stringify(values ?? null), [values]);

    // Rascunho encontrado ao abrir (recalculado quando o formulário passa a valer: chave nova)
    const [loaded, setLoaded] = useState(() => ({ key, draft: key ? loadDraft(key) : null }));
    if (loaded.key !== key) setLoaded({ key, draft: key ? loadDraft(key) : null });
    const pending = loaded.key === key ? loaded.draft : null;

    const latest = useRef({ key, valuesJson, dirty: false, blocked: false });
    useEffect(() => {
        latest.current = { key, valuesJson, dirty, blocked: Boolean(pending) || busy };
    });

    // Grava com pequena espera. Não grava enquanto há um rascunho antigo aguardando decisão (não sobrescrever)
    useEffect(() => {
        if (!key || pending || busy) return undefined;
        if (!dirty) {
            clearDraft(key);
            return undefined;
        }
        const t = setTimeout(() => { saveDraft(key, JSON.parse(valuesJson)); }, SAVE_DELAY_MS);
        return () => clearTimeout(t);
    }, [key, valuesJson, dirty, pending, busy]);

    // Aviso do navegador ao fechar/recarregar a aba com alterações; grava na hora para não perder o último trecho
    useEffect(() => {
        if (!dirty) return undefined;
        const onBeforeUnload = (e) => {
            const cur = latest.current;
            if (cur.key && cur.dirty && !cur.blocked) saveDraft(cur.key, JSON.parse(cur.valuesJson));
            e.preventDefault();
            e.returnValue = '';
        };
        window.addEventListener('beforeunload', onBeforeUnload);
        return () => window.removeEventListener('beforeunload', onBeforeUnload);
    }, [dirty]);

    const restore = useCallback(() => {
        if (!pending) return;
        const saved = pending.values;
        setLoaded({ key, draft: null });
        onRestore?.({ ...(baseline && typeof baseline === 'object' ? baseline : {}), ...saved });
    }, [pending, key, baseline, onRestore]);

    const dismiss = useCallback(() => {
        clearDraft(key);
        setLoaded({ key, draft: null });
    }, [key]);

    /** Apaga o rascunho (use depois de salvar com sucesso ou de descartar). */
    const clear = useCallback(() => {
        clearDraft(key);
        setLoaded({ key, draft: null });
    }, [key]);

    const [closing, setClosing] = useState(null); // { close } enquanto o aviso está aberto
    const guardClose = useCallback((close) => () => {
        if (busy) return;
        if (dirty) setClosing({ close });
        else close();
    }, [busy, dirty]);

    const dialogProps = {
        open: Boolean(closing),
        onStay: () => setClosing(null),
        onKeep: () => { const c = closing?.close; setClosing(null); c?.(); },
        onDiscard: () => { const c = closing?.close; clear(); setClosing(null); c?.(); }
    };

    return { dirty, pending, restore, dismiss, clear, guardClose, dialogProps };
};

export default useFormDraft;
