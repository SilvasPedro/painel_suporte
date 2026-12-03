import React, { useEffect, useRef, useState } from 'react';
import { ImagePlus, Loader2, AlertCircle } from 'lucide-react';
import AttachmentGallery from '../attachments/AttachmentGallery';
import {
    ATTACHMENT_LIMITS, validatePickedFile, uploadAttachment, describeUploadError
} from '../../../services/attachments';
import { formatBytes } from '../../../utils/imageCompress';

const ACCEPT = 'image/png,image/jpeg,image/webp,image/gif,application/pdf';

/**
 * Campo de anexos do formulário: escolher, arrastar ou colar (Ctrl+V) um print.
 * As imagens são compactadas e enviadas na hora; a lista fica no formulário e só vai para o chamado ao salvar.
 *
 * @param {Array} attachments anexos já enviados
 * @param {(att: object) => void} onAdd chamado com os dados de cada arquivo enviado
 * @param {(att: object) => void} onRemove chamado ao remover uma miniatura
 * @param {{ uid: string, name: string }} uploader quem envia
 */
export default function AttachmentField({ attachments = [], onAdd, onRemove, uploader, disabled = false }) {
    const inputRef = useRef(null);
    const countRef = useRef(attachments.length);
    const [dragging, setDragging] = useState(false);
    const [uploads, setUploads] = useState([]);   // { key, name, progress }
    const [errors, setErrors] = useState([]);

    // quantos arquivos já ocupam vaga (enviados + em envio); o laço de addFiles precisa do valor atual, sem esperar a tela
    useEffect(() => { countRef.current = attachments.length + uploads.length; }, [attachments.length, uploads.length]);

    const addFiles = async (fileList) => {
        const files = Array.from(fileList || []);
        if (!files.length || disabled) return;
        const problems = [];

        for (const file of files) {
            const check = validatePickedFile(file, countRef.current);
            if (!check.ok) { problems.push(check.error); continue; }

            const key = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
            countRef.current += 1;
            setUploads((prev) => [...prev, { key, name: file.name || 'imagem', progress: 0 }]);
            try {
                const att = await uploadAttachment(file, {
                    uid: uploader?.uid,
                    uploaderName: uploader?.name,
                    onProgress: (progress) => setUploads((prev) => prev.map((u) => (u.key === key ? { ...u, progress } : u)))
                });
                onAdd(att);
            } catch (e) {
                problems.push(describeUploadError(e));
            } finally {
                countRef.current -= 1;
                setUploads((prev) => prev.filter((u) => u.key !== key));
            }
        }
        setErrors(problems);
    };

    // Ctrl+V com um print na área de transferência (texto colado continua normal)
    useEffect(() => {
        const onPaste = (e) => {
            const files = Array.from(e.clipboardData?.files || []).filter((f) => f.type.startsWith('image/'));
            if (!files.length) return;
            e.preventDefault();
            addFiles(files);
        };
        document.addEventListener('paste', onPaste);
        return () => document.removeEventListener('paste', onPaste);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [disabled, uploader?.uid]);

    const full = attachments.length + uploads.length >= ATTACHMENT_LIMITS.maxFiles;

    return (
        <div className="space-y-3">
            <div
                onDragOver={(e) => { e.preventDefault(); if (!full) setDragging(true); }}
                onDragLeave={() => setDragging(false)}
                onDrop={(e) => { e.preventDefault(); setDragging(false); addFiles(e.dataTransfer?.files); }}
                className={`rounded-xl border-2 border-dashed px-4 py-4 flex flex-col sm:flex-row items-center gap-3 transition-colors ${dragging ? 'border-rose-500 bg-rose-500/5' : 'border-subtle bg-canvas'}`}
            >
                <div className="w-10 h-10 rounded-xl bg-rose-500/10 border border-rose-500/20 flex items-center justify-center shrink-0">
                    <ImagePlus className="w-5 h-5 text-rose-500" aria-hidden="true" />
                </div>
                <div className="flex-1 text-center sm:text-left min-w-0">
                    <p className="text-sm font-semibold text-primary-hub">Cole um print com <kbd className="px-1.5 py-0.5 rounded bg-subtle border border-subtle text-[11px] font-mono">Ctrl</kbd> + <kbd className="px-1.5 py-0.5 rounded bg-subtle border border-subtle text-[11px] font-mono">V</kbd> ou arraste arquivos aqui</p>
                    <p className="text-[11px] text-muted-hub mt-0.5">PNG, JPG, WebP, GIF ou PDF · até {ATTACHMENT_LIMITS.maxFiles} arquivos · as imagens são reduzidas automaticamente</p>
                </div>
                <button
                    type="button"
                    onClick={() => inputRef.current?.click()}
                    disabled={disabled || full}
                    className="px-3.5 py-2 rounded-xl border border-subtle bg-surface hover:bg-subtle text-xs font-bold text-secondary-hub cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                >
                    Escolher arquivo
                </button>
                <input
                    ref={inputRef}
                    type="file"
                    accept={ACCEPT}
                    multiple
                    className="sr-only"
                    tabIndex={-1}
                    aria-label="Escolher arquivos para anexar"
                    onChange={(e) => { addFiles(e.target.files); e.target.value = ''; }}
                />
            </div>

            {uploads.length > 0 && (
                <ul className="space-y-1.5" aria-live="polite">
                    {uploads.map((u) => (
                        <li key={u.key} className="flex items-center gap-2 text-xs text-secondary-hub">
                            <Loader2 className="w-3.5 h-3.5 animate-spin text-rose-500 shrink-0" aria-hidden="true" />
                            <span className="truncate flex-1">{u.name}</span>
                            <span className="font-mono text-muted-hub">{u.progress}%</span>
                        </li>
                    ))}
                </ul>
            )}

            {errors.length > 0 && (
                <ul className="space-y-1" role="alert">
                    {errors.map((msg, i) => (
                        <li key={i} className="flex items-start gap-1.5 text-xs text-rose-600 dark:text-rose-400">
                            <AlertCircle className="w-3.5 h-3.5 mt-px shrink-0" aria-hidden="true" />{msg}
                        </li>
                    ))}
                </ul>
            )}

            <AttachmentGallery attachments={attachments} onRemove={onRemove} size="md" />

            {attachments.length > 0 && (
                <p className="text-[11px] text-muted-hub">
                    {attachments.length} {attachments.length === 1 ? 'anexo' : 'anexos'} · {formatBytes(attachments.reduce((sum, a) => sum + (a.size || 0), 0))} no total. Clique em uma imagem para ver em tela cheia.
                </p>
            )}
        </div>
    );
}
