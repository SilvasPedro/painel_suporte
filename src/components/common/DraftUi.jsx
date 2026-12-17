import React from 'react';
import { AlertTriangle, FileClock } from 'lucide-react';
import { formatDraftTime } from '../../utils/draftStorage';
import { ModalFrame } from '../ui/Modal';

/** Faixa mostrada ao abrir um formulário que tem rascunho guardado. */
export const DraftRestoreBanner = ({ pending, onRestore, onDismiss, note = '' }) => {
    if (!pending) return null;
    return (
        <div role="status" className="flex flex-col sm:flex-row sm:items-center gap-3 p-3.5 rounded-2xl border border-amber-500/30 bg-amber-500/10 text-xs">
            <div className="flex items-start gap-2.5 flex-1 min-w-0">
                <FileClock className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" aria-hidden="true" />
                <p className="text-secondary-hub leading-relaxed">
                    <strong className="text-primary-hub">Rascunho encontrado</strong> (salvo em {formatDraftTime(pending.savedAt)} neste navegador).
                    {note ? ` ${note}` : ''}
                </p>
            </div>
            <div className="flex gap-2 shrink-0">
                <button type="button" onClick={onDismiss} className="px-3 py-1.5 rounded-lg border border-strong text-secondary-hub hover:bg-subtle font-bold cursor-pointer">Descartar</button>
                <button type="button" onClick={onRestore} className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-bold cursor-pointer">Restaurar</button>
            </div>
        </div>
    );
};

/** Aviso ao fechar o formulário com texto digitado. O rascunho já está guardado: sair mantém, descartar apaga. */
export const DraftCloseDialog = ({ open, onStay, onKeep, onDiscard, keepLabel = 'Sair e manter rascunho' }) => {
    if (!open) return null;
    return (
        <ModalFrame className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-zinc-950/60 backdrop-blur-xs" role="alertdialog" labelledBy="draft-close-title" onClose={onStay}>
            <div className="bg-surface border border-subtle rounded-2xl shadow-2xl max-w-sm w-full p-5 text-center space-y-3">
                <div className="w-11 h-11 mx-auto rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-600">
                    <AlertTriangle className="w-5 h-5" aria-hidden="true" />
                </div>
                <h4 id="draft-close-title" className="text-sm font-bold text-primary-hub">Sair sem salvar?</h4>
                <p className="text-xs text-secondary-hub">O que você digitou fica guardado como rascunho neste navegador por 7 dias. Anexos não entram no rascunho.</p>
                <div className="flex flex-col gap-2 pt-1">
                    <button type="button" autoFocus data-autofocus onClick={onStay} className="py-2.5 border border-subtle hover:bg-subtle text-secondary-hub rounded-xl text-xs font-bold cursor-pointer">Continuar editando</button>
                    <button type="button" onClick={onKeep} className="py-2.5 border border-strong hover:bg-subtle text-primary-hub rounded-xl text-xs font-bold cursor-pointer">{keepLabel}</button>
                    <button type="button" onClick={onDiscard} className="py-2.5 bg-rose-600 hover:bg-rose-500 text-white rounded-xl text-xs font-bold cursor-pointer">Descartar tudo</button>
                </div>
            </div>
        </ModalFrame>
    );
};
