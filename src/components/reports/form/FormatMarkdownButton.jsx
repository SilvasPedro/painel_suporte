import React, { useState } from 'react';
import { Loader2, Undo2, AlertCircle } from 'lucide-react';
import { ClaudeLogo } from '../../floating/ClaudeBadge';
import { formatMarkdownWithAI, checkTextBeforeFormat } from '../../../services/markdownFormatter';

/**
 * Botão "Formatar com IA": envia o texto ao Claude Haiku e troca pelo Markdown organizado.
 * O texto original fica guardado e o botão "Desfazer" o devolve, então formatar nunca perde o que foi escrito.
 *
 * @param {string} value texto atual
 * @param {(text: string) => void} onApply recebe o texto novo (formatado ou o original, ao desfazer)
 */
export default function FormatMarkdownButton({ value, onApply, disabled = false, compact = false }) {
    const [loading, setLoading] = useState(false);
    const [original, setOriginal] = useState(null);
    const [error, setError] = useState('');

    const run = async () => {
        const problem = checkTextBeforeFormat(value);
        if (problem) { setError(problem); return; }
        setError('');
        setLoading(true);
        try {
            const formatted = await formatMarkdownWithAI(value);
            setOriginal(value);
            onApply(formatted);
        } catch (e) {
            setError(e?.message || 'Não foi possível formatar agora.');
        } finally {
            setLoading(false);
        }
    };

    const undo = () => {
        if (original === null) return;
        onApply(original);
        setOriginal(null);
        setError('');
    };

    return (
        <div className="flex flex-col items-start gap-1">
            <div className="flex items-center gap-1.5">
                <button
                    type="button"
                    onClick={run}
                    disabled={disabled || loading}
                    title="Organiza o texto em Markdown com IA (lista, negrito, código). O conteúdo não muda e dá para desfazer."
                    className={`inline-flex items-center gap-1.5 rounded-lg border font-bold transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed bg-[#D97757]/10 border-[#D97757]/40 text-[#A8522F] dark:text-[#EBA183] hover:bg-[#D97757]/20 hover:border-[#D97757]/60 ${compact ? 'px-2 py-1 text-[11px]' : 'px-2.5 py-1.5 text-xs'}`}
                >
                    {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin text-[#D97757]" aria-hidden="true" /> : <ClaudeLogo className="w-3.5 h-3.5" />}
                    <span>{loading ? 'Formatando…' : 'Formatar com IA'}</span>
                </button>
                {original !== null && !loading && (
                    <button
                        type="button"
                        onClick={undo}
                        className={`inline-flex items-center gap-1 rounded-lg border border-subtle bg-canvas text-secondary-hub hover:bg-subtle font-semibold cursor-pointer ${compact ? 'px-2 py-1 text-[11px]' : 'px-2.5 py-1.5 text-xs'}`}
                    >
                        <Undo2 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Desfazer</span>
                    </button>
                )}
            </div>
            {error && (
                <p role="alert" className="flex items-start gap-1 text-[11px] text-rose-600 dark:text-rose-400">
                    <AlertCircle className="w-3 h-3 mt-px shrink-0" aria-hidden="true" />{error}
                </p>
            )}
        </div>
    );
}
