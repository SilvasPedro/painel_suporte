import React, { useRef, useState } from 'react';
import { Edit3, Eye, Bold, Italic, List, ListOrdered, Code, Link2, Quote, Table, AlertTriangle } from 'lucide-react';
import SafeMarkdown from '../SafeMarkdown';
import FormatMarkdownButton from './FormatMarkdownButton';

const TABLE_TEMPLATE = '\n| Item | Detalhe | Status |\n| :--- | :--- | :--- |\n| Exemplo 1 | Descrição | Concluído |\n| Exemplo 2 | Descrição | Pendente |\n';

const TOOLS = [
    { key: 'bold', icon: Bold, label: 'Negrito', before: '**', after: '**', placeholder: 'negrito' },
    { key: 'italic', icon: Italic, label: 'Itálico', before: '*', after: '*', placeholder: 'itálico' },
    { key: 'ul', icon: List, label: 'Lista com marcadores', before: '\n- ', after: '', placeholder: 'Item da lista' },
    { key: 'ol', icon: ListOrdered, label: 'Lista numerada', before: '\n1. ', after: '', placeholder: 'Passo' },
    { key: 'code', icon: Code, label: 'Bloco de código ou log', before: '\n```\n', after: '\n```\n', placeholder: 'comando ou log' },
    { key: 'link', icon: Link2, label: 'Link', before: '[', after: '](https://)', placeholder: 'texto do link' },
    { key: 'quote', icon: Quote, label: 'Citação', before: '\n> ', after: '', placeholder: 'observação' }
];

/**
 * Editor de texto com Markdown: abas Escrever/Prévia, barra de formatação e "Formatar com IA".
 * Controlado por `value` / `onChange(texto)`.
 */
export default function MarkdownEditor({
    id = 'markdown-editor', value, onChange, error = '', rows = 8, placeholder = '', disabled = false
}) {
    const [tab, setTab] = useState('write');
    const areaRef = useRef(null);

    const insert = (before, after = '', fallback = '') => {
        const area = areaRef.current;
        if (!area) { onChange(`${value}${before}${fallback}${after}`); return; }
        const start = area.selectionStart;
        const end = area.selectionEnd;
        const selected = value.substring(start, end) || fallback;
        onChange(value.substring(0, start) + before + selected + after + value.substring(end));
        setTimeout(() => {
            area.focus();
            const from = start + before.length;
            area.setSelectionRange(from, from + selected.length);
        }, 0);
    };

    const tabClass = (active) => `px-3 py-1 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${active ? 'bg-surface text-primary-hub shadow-xs border border-subtle' : 'text-muted-hub hover:text-primary-hub'}`;

    return (
        <div className="space-y-2">
            <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-1 bg-canvas p-1 rounded-xl border border-subtle" role="tablist" aria-label="Modo do editor">
                    <button type="button" role="tab" aria-selected={tab === 'write'} onClick={() => setTab('write')} className={tabClass(tab === 'write')}>
                        <Edit3 className="w-3.5 h-3.5" aria-hidden="true" /><span>Escrever</span>
                    </button>
                    <button type="button" role="tab" aria-selected={tab === 'preview'} onClick={() => setTab('preview')} className={tabClass(tab === 'preview')}>
                        <Eye className="w-3.5 h-3.5" aria-hidden="true" /><span>Prévia</span>
                    </button>
                </div>
                <FormatMarkdownButton value={value} onApply={(text) => { onChange(text); setTab('write'); }} disabled={disabled} />
            </div>

            {tab === 'write' && (
                <div className="flex items-center gap-0.5 flex-wrap" role="toolbar" aria-label="Formatação">
                    {TOOLS.map((tool) => {
                        const ToolIcon = tool.icon;
                        return (
                            <button key={tool.key} type="button" onClick={() => insert(tool.before, tool.after, tool.placeholder)} title={tool.label} aria-label={tool.label}
                                className="p-1.5 hover:bg-subtle rounded-lg text-secondary-hub transition-colors cursor-pointer">
                                <ToolIcon className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                        );
                    })}
                    <button type="button" onClick={() => insert(TABLE_TEMPLATE)} title="Tabela" aria-label="Inserir tabela"
                        className="p-1.5 hover:bg-subtle rounded-lg text-secondary-hub transition-colors cursor-pointer">
                        <Table className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                </div>
            )}

            {tab === 'preview' ? (
                <div className="p-4 rounded-xl border border-subtle bg-canvas min-h-[180px] text-sm overflow-x-auto text-primary-hub">
                    {value.trim() ? <SafeMarkdown content={value} /> : <span className="text-muted-hub italic">Nada para mostrar ainda.</span>}
                </div>
            ) : (
                <textarea
                    id={id}
                    ref={areaRef}
                    rows={rows}
                    value={value}
                    disabled={disabled}
                    onChange={(e) => onChange(e.target.value)}
                    placeholder={placeholder}
                    aria-invalid={!!error}
                    aria-describedby={error ? `${id}-error` : undefined}
                    className={`w-full p-4 border rounded-xl outline-none text-sm leading-relaxed transition-all font-sans resize-y bg-canvas text-primary-hub placeholder:text-muted-hub ${error ? 'border-rose-400 bg-rose-500/5 focus:ring-2 focus:ring-rose-500' : 'border-subtle focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20'}`}
                />
            )}

            <div className="flex items-center justify-between text-[11px] text-muted-hub">
                <span>Escreva à vontade e use <strong>Formatar com IA</strong> para organizar o texto.</span>
                <span>{value.length} caracteres</span>
            </div>
            {error && (
                <p id={`${id}-error`} role="alert" className="text-xs text-rose-600 dark:text-rose-400 flex items-center gap-1 font-medium">
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />{error}
                </p>
            )}
        </div>
    );
}
