import React, { useMemo, useState } from 'react';
import { FileText, X, Paperclip } from 'lucide-react';
import ImageLightbox from './ImageLightbox';
import { isImageAttachment, isSafeAttachmentUrl } from '../../../services/attachments';
import { formatBytes } from '../../../utils/imageCompress';

/**
 * Miniaturas dos anexos de um chamado. Clique na miniatura abre a imagem em tela cheia; PDF abre em nova aba.
 * Com `onRemove`, cada miniatura ganha um botão para remover (uso no formulário).
 *
 * @param {Array} attachments dados gravados no chamado (url, name, type, size, width, height)
 * @param {'sm'|'md'} size tamanho da miniatura
 */
export default function AttachmentGallery({ attachments = [], onRemove = null, size = 'md', title = '' }) {
    const [openIndex, setOpenIndex] = useState(-1);

    const safe = useMemo(() => (Array.isArray(attachments) ? attachments : []).filter((a) => a && isSafeAttachmentUrl(a.url)), [attachments]);
    const images = useMemo(() => safe.filter(isImageAttachment), [safe]);

    if (safe.length === 0) return null;

    const box = size === 'sm' ? 'w-16 h-16' : 'w-24 h-24 sm:w-28 sm:h-28';

    return (
        <div>
            {title && (
                <h4 className="text-xs font-bold text-secondary-hub uppercase tracking-wider flex items-center gap-1.5 mb-2">
                    <Paperclip className="w-3.5 h-3.5 text-rose-500" aria-hidden="true" />
                    {title} <span className="text-muted-hub font-semibold normal-case tracking-normal">({safe.length})</span>
                </h4>
            )}
            <ul className="flex flex-wrap gap-2.5">
                {safe.map((att) => {
                    const isImage = isImageAttachment(att);
                    const imageIndex = isImage ? images.indexOf(att) : -1;
                    return (
                        <li key={att.id || att.path || att.url} className={`relative group ${box} shrink-0`}>
                            {isImage ? (
                                <button
                                    type="button"
                                    onClick={() => setOpenIndex(imageIndex)}
                                    className="w-full h-full rounded-xl overflow-hidden border border-subtle bg-subtle hover:border-rose-500/60 hover:shadow-md transition-all cursor-zoom-in focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
                                    title={`${att.name || 'Imagem'} · clique para ampliar`}
                                    aria-label={`Ampliar ${att.name || 'imagem'}`}
                                >
                                    <img src={att.url} alt={att.name || 'Anexo'} loading="lazy" className="w-full h-full object-cover" />
                                </button>
                            ) : (
                                <a
                                    href={att.url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="w-full h-full rounded-xl border border-subtle bg-subtle hover:border-rose-500/60 flex flex-col items-center justify-center gap-1 p-1.5 text-center transition-colors"
                                    title={att.name}
                                >
                                    <FileText className="w-6 h-6 text-rose-500" aria-hidden="true" />
                                    <span className="text-[10px] font-semibold text-secondary-hub leading-tight line-clamp-2 break-all">{att.name}</span>
                                    {att.size ? <span className="text-[9px] text-muted-hub">{formatBytes(att.size)}</span> : null}
                                </a>
                            )}
                            {onRemove && (
                                <button
                                    type="button"
                                    onClick={() => onRemove(att)}
                                    className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-zinc-900 text-white border border-white/30 flex items-center justify-center shadow cursor-pointer hover:bg-rose-600 transition-colors"
                                    aria-label={`Remover ${att.name || 'anexo'}`}
                                    title="Remover"
                                >
                                    <X className="w-3 h-3" />
                                </button>
                            )}
                        </li>
                    );
                })}
            </ul>

            {openIndex >= 0 && (
                <ImageLightbox images={images} index={openIndex} onIndexChange={setOpenIndex} onClose={() => setOpenIndex(-1)} />
            )}
        </div>
    );
}
