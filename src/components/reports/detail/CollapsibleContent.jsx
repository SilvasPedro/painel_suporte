import React, { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { isLongContent } from './contentLength';

/**
 * Mostra só o início de um conteúdo longo, com "Ver tudo" / "Mostrar menos".
 * Quando o conteúdo é curto, aparece inteiro e sem botão.
 */
export default function CollapsibleContent({ text, children, maxHeightClass = 'max-h-80' }) {
    const long = isLongContent(text);
    const [open, setOpen] = useState(false);
    const collapsed = long && !open;

    return (
        <div>
            <div className={`relative ${collapsed ? `${maxHeightClass} overflow-hidden` : ''}`}>
                {children}
                {collapsed && (
                    <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-16"
                        style={{ backgroundImage: 'linear-gradient(to bottom, transparent, var(--bg-surface))' }} />
                )}
            </div>
            {long && (
                <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open}
                    className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-rose-600 dark:text-rose-400 hover:underline cursor-pointer">
                    {open ? <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" /> : <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />}
                    {open ? 'Mostrar menos' : 'Ver descrição completa'}
                </button>
            )}
        </div>
    );
}
