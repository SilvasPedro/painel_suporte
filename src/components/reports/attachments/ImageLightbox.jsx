import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { X, ChevronLeft, ChevronRight, Download, ZoomIn, ZoomOut } from 'lucide-react';

/**
 * Visualização em tela cheia das imagens de um chamado.
 * - Esc fecha só a imagem (não o chamado que está por trás); setas trocam de imagem; clique na imagem alterna o zoom.
 * - Fica em um portal no <body>, por cima de qualquer modal.
 */
export default function ImageLightbox({ images = [], index = 0, onClose, onIndexChange }) {
    const [zoomed, setZoomed] = useState(false);
    const closeRef = useRef(null);
    const current = images[index];
    const hasMany = images.length > 1;

    const go = (step) => {
        if (!hasMany) return;
        setZoomed(false);
        onIndexChange((index + step + images.length) % images.length);
    };

    useEffect(() => {
        if (!current) return undefined;
        const previous = document.activeElement;
        closeRef.current?.focus();
        const handle = (e) => {
            if (e.key === 'Escape') { e.stopPropagation(); onClose(); }
            else if (e.key === 'ArrowLeft') { e.stopPropagation(); go(-1); }
            else if (e.key === 'ArrowRight') { e.stopPropagation(); go(1); }
        };
        // fase de captura: o modal do chamado, que também ouve Esc e setas, não recebe estas teclas
        window.addEventListener('keydown', handle, true);
        return () => {
            window.removeEventListener('keydown', handle, true);
            if (previous && typeof previous.focus === 'function') previous.focus();
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [current, index, images.length]);

    if (!current || typeof document === 'undefined') return null;

    return createPortal(
        <div
            role="dialog"
            aria-modal="true"
            aria-label={`Imagem ${index + 1} de ${images.length}: ${current.name || 'anexo'}`}
            className="fixed inset-0 z-[200] bg-zinc-950/90 backdrop-blur-sm flex flex-col"
            onClick={onClose}
        >
            <div className="flex items-center justify-between gap-3 px-4 py-3 text-white" onClick={(e) => e.stopPropagation()}>
                <div className="min-w-0">
                    <p className="text-sm font-semibold truncate">{current.name || 'Anexo'}</p>
                    <p className="text-xs text-white/60">
                        {hasMany ? `${index + 1} de ${images.length}` : 'Imagem'}
                        {current.width && current.height ? ` · ${current.width}×${current.height}` : ''}
                    </p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                    <button type="button" onClick={() => setZoomed((z) => !z)} className="p-2 rounded-xl hover:bg-white/10 cursor-pointer" aria-label={zoomed ? 'Ajustar à tela' : 'Tamanho real'} title={zoomed ? 'Ajustar à tela' : 'Tamanho real'}>
                        {zoomed ? <ZoomOut className="w-5 h-5" /> : <ZoomIn className="w-5 h-5" />}
                    </button>
                    <a href={current.url} target="_blank" rel="noopener noreferrer" download={current.name || undefined} className="p-2 rounded-xl hover:bg-white/10" aria-label="Abrir ou baixar o original" title="Abrir ou baixar">
                        <Download className="w-5 h-5" />
                    </a>
                    <button ref={closeRef} type="button" onClick={onClose} className="p-2 rounded-xl hover:bg-white/10 cursor-pointer" aria-label="Fechar (Esc)" title="Fechar (Esc)">
                        <X className="w-5 h-5" />
                    </button>
                </div>
            </div>

            <div className={`relative flex-1 min-h-0 flex items-center justify-center ${zoomed ? 'overflow-auto' : 'overflow-hidden'} px-4 pb-4`}>
                {hasMany && (
                    <button type="button" onClick={(e) => { e.stopPropagation(); go(-1); }} className="fixed left-3 top-1/2 -translate-y-1/2 p-3 rounded-full bg-black/40 hover:bg-black/60 text-white cursor-pointer z-10" aria-label="Imagem anterior">
                        <ChevronLeft className="w-6 h-6" />
                    </button>
                )}
                <img
                    src={current.url}
                    alt={current.name || 'Anexo'}
                    onClick={(e) => { e.stopPropagation(); setZoomed((z) => !z); }}
                    className={zoomed ? 'max-w-none cursor-zoom-out m-auto' : 'max-w-full max-h-full object-contain cursor-zoom-in rounded-lg shadow-2xl'}
                    draggable={false}
                />
                {hasMany && (
                    <button type="button" onClick={(e) => { e.stopPropagation(); go(1); }} className="fixed right-3 top-1/2 -translate-y-1/2 p-3 rounded-full bg-black/40 hover:bg-black/60 text-white cursor-pointer z-10" aria-label="Próxima imagem">
                        <ChevronRight className="w-6 h-6" />
                    </button>
                )}
            </div>
        </div>,
        document.body
    );
}
