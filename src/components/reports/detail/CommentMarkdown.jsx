import React from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeSanitize, { defaultSchema } from 'rehype-sanitize';

/**
 * Markdown enxuto para comentários e atualizações de status: negrito, itálico, sublinhado, riscado,
 * código, listas, citação e links. Títulos, tabelas, imagens e HTML cru viram texto simples.
 * Sublinhado usa ++texto++ (o Markdown comum não tem sublinhado).
 */

export const COMMENT_ALLOWED = ['p', 'br', 'strong', 'em', 'del', 'u', 'code', 'pre', 'a', 'ul', 'ol', 'li', 'blockquote'];

const SCHEMA = {
    ...defaultSchema,
    tagNames: COMMENT_ALLOWED,
    attributes: { a: ['href', 'title'] },
    protocols: { href: ['http', 'https', 'mailto'] }
};

const UNDERLINE = /\+\+(?=\S)([^+\n]+?)(?<=\S)\+\+/g;

/** Plugin remark: troca ++texto++ por um nó que vira <u>. Não mexe em código nem em links. */
export function remarkUnderline() {
    const walk = (node) => {
        if (!node?.children || node.type === 'link' || node.type === 'linkReference') return;
        const next = [];
        for (const child of node.children) {
            if (child.type !== 'text' || !child.value.includes('++')) {
                walk(child);
                next.push(child);
                continue;
            }
            let last = 0;
            let match;
            UNDERLINE.lastIndex = 0;
            while ((match = UNDERLINE.exec(child.value)) !== null) {
                if (match.index > last) next.push({ type: 'text', value: child.value.slice(last, match.index) });
                next.push({ type: 'underline', data: { hName: 'u' }, children: [{ type: 'text', value: match[1] }] });
                last = match.index + match[0].length;
            }
            if (last === 0) next.push(child);
            else if (last < child.value.length) next.push({ type: 'text', value: child.value.slice(last) });
        }
        node.children = next;
    };
    return (tree) => walk(tree);
}

const COMPONENTS = {
    p: ({ children }) => <p className="mb-2 last:mb-0 whitespace-pre-line">{children}</p>,
    strong: ({ children }) => <strong className="font-bold text-primary-hub">{children}</strong>,
    em: ({ children }) => <em className="italic">{children}</em>,
    u: ({ children }) => <u className="underline underline-offset-2">{children}</u>,
    del: ({ children }) => <del className="line-through opacity-80">{children}</del>,
    ul: ({ children }) => <ul className="list-disc pl-5 mb-2 last:mb-0 space-y-0.5">{children}</ul>,
    ol: ({ children }) => <ol className="list-decimal pl-5 mb-2 last:mb-0 space-y-0.5">{children}</ol>,
    blockquote: ({ children }) => <blockquote className="border-l-4 border-strong pl-3 my-2 italic text-muted-hub">{children}</blockquote>,
    a: ({ href, children }) => (
        /^(https?:\/\/|mailto:)/i.test(href || '')
            ? <a href={href} target="_blank" rel="noopener noreferrer" className="font-semibold underline underline-offset-2 text-sky-600 dark:text-sky-400 break-all">{children}</a>
            : <span>{children}</span>
    ),
    code: ({ children }) => <code className="px-1 py-0.5 rounded font-mono text-xs border border-subtle bg-subtle text-primary-hub">{children}</code>,
    pre: ({ children }) => <pre className="p-2.5 rounded-lg font-mono text-xs overflow-x-auto my-2 border border-subtle bg-subtle text-primary-hub">{children}</pre>
};

export default function CommentMarkdown({ text = '', className = '' }) {
    const value = String(text || '');
    if (!value.trim()) return null;
    return (
        <div className={`text-sm text-secondary-hub leading-relaxed break-words ${className}`}>
            <ReactMarkdown
                remarkPlugins={[remarkGfm, remarkUnderline]}
                rehypePlugins={[[rehypeSanitize, SCHEMA]]}
                allowedElements={COMMENT_ALLOWED}
                unwrapDisallowed
                components={COMPONENTS}
            >
                {value}
            </ReactMarkdown>
        </div>
    );
}
