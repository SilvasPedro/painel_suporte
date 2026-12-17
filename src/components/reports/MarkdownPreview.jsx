import React, { memo, useMemo } from 'react';
import SafeMarkdown from './SafeMarkdown';

const MAX_CHARS = 500;

// Prévia compacta do Markdown para cartões: títulos do tamanho do texto, listas e parágrafos juntinhos,
// altura limitada com esmaecimento no fim. O toque cai no cartão (sem clicar em links da prévia).
const COMPACT = [
    'pointer-events-none max-h-[4.6rem] overflow-hidden text-xs! leading-snug! text-gray-500!',
    '[mask-image:linear-gradient(to_bottom,black_55%,transparent)]',
    '[&_:is(h1,h2,h3,h4,h5,h6)]:text-xs! [&_:is(h1,h2,h3,h4,h5,h6)]:m-0! [&_:is(h1,h2,h3,h4,h5,h6)]:p-0! [&_:is(h1,h2,h3,h4,h5,h6)]:border-0! [&_:is(h1,h2,h3,h4,h5,h6)]:font-bold! [&_:is(h1,h2,h3,h4,h5,h6)]:text-gray-700!',
    '[&_p]:mb-0.5! [&_p]:text-xs! [&_ul]:mb-0.5! [&_ol]:mb-0.5! [&_ul]:pl-4! [&_ol]:pl-4! [&_ul]:space-y-0! [&_ol]:space-y-0! [&_li]:text-xs!',
    '[&_pre]:text-[10px]! [&_pre]:p-1! [&_pre]:my-0.5! [&_table]:text-[10px]! [&_blockquote]:my-0.5!'
].join(' ');

/** Renderiza o início da descrição em Markdown para a prévia do cartão do Kanban. */
function MarkdownPreview({ content }) {
    const text = useMemo(() => {
        const raw = String(content ?? '');
        return raw.length > MAX_CHARS ? raw.slice(0, MAX_CHARS) : raw;
    }, [content]);
    if (!text.trim()) return null;
    return <SafeMarkdown content={text} className={COMPACT} />;
}

export default memo(MarkdownPreview);
