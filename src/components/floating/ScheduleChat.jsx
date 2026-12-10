import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { X, Send, Reply, Trash2, Paperclip, Loader2, AlertCircle, HelpCircle, CornerUpLeft, Maximize2, Minimize2 } from 'lucide-react';
import { addDoc, collection, deleteDoc, doc } from 'firebase/firestore';
import { db } from '../../services/firebase';
import { useAuth } from '../../context/AuthContext';
import { subscribeSharedCollection } from '../../services/dataCache';
import { resolveAccessLevel, isViewerOnly, getRoleLabel } from '../../services/rbac';
import {
    ATTACHMENT_LIMITS, validatePickedFile, uploadAttachment, deleteAttachment, describeUploadError
} from '../../services/attachments';
import { resolveAuthorPhoto } from '../../utils/reportTimeline';
import {
    SCHEDULE_CHAT_COLLECTION, SCHEDULE_CHAT_OPEN_EVENT, SCHEDULE_CHAT_SEEN_EVENT, SCHEDULE_CHAT_MAX_LENGTH,
    openScheduleChat, countUnreadChat, buildChatMessage, sortChatMessages, previewText, formatChatTime, loadChatSeen, saveChatSeen
} from '../../utils/scheduleChat';
import CommentMarkdown from '../reports/detail/CommentMarkdown';
import AttachmentGallery from '../reports/attachments/AttachmentGallery';
import FormatMarkdownButton from '../reports/form/FormatMarkdownButton';
import { cn } from '../../utils/cn';
import { sendScheduleChatDm } from '../../services/discordDm';

const ACCEPT = 'image/png,image/jpeg,image/webp,image/gif,application/pdf';

// Tamanho da janela (arrastar as bordas ou ampliar). A janela fica ancorada no canto inferior direito.
const SIZE_KEY = 'scheduleChat:size';
const MIN_W = 320;
const MIN_H = 360;
const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
const maxW = () => Math.max(MIN_W, window.innerWidth - 32);
const maxH = () => Math.max(MIN_H, window.innerHeight - 112);

const loadSize = () => {
    try {
        const s = JSON.parse(localStorage.getItem(SIZE_KEY) || 'null');
        if (s && Number.isFinite(s.w) && Number.isFinite(s.h)) return { w: s.w, h: s.h };
    } catch { /* sem acesso ao armazenamento */ }
    return null;
};

/** Foto de perfil em miniatura; sem foto (ou se não carregar) mostra a inicial. */
function ChatAvatar({ name, photo, staff }) {
    const [failed, setFailed] = useState('');
    const showPhoto = photo && failed !== photo;
    return (
        <div
            aria-hidden="true"
            className={cn(
                'w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold shrink-0 border overflow-hidden',
                showPhoto ? 'bg-subtle border-subtle' : staff ? 'bg-indigo-600 text-white border-indigo-700' : 'bg-subtle text-secondary-hub border-subtle'
            )}
        >
            {showPhoto
                ? <img src={photo} alt="" loading="lazy" referrerPolicy="no-referrer" onError={() => setFailed(photo)} className="w-full h-full object-cover" />
                : (name || 'U').charAt(0).toUpperCase()}
        </div>
    );
}

function MessageItem({ message, mine, photo, canDelete, canReply, onReply, onDelete, onJump, deleting }) {
    const [confirming, setConfirming] = useState(false);
    const staff = Boolean(message.isStaff);
    const bubble = mine
        ? 'bg-rose-500/10 border-rose-500/30 dark:bg-rose-500/15 dark:border-rose-400/30'
        : staff
            ? 'bg-indigo-500/5 border-indigo-500/30 dark:bg-indigo-500/15 dark:border-indigo-400/35'
            : 'bg-surface border-subtle dark:bg-white/5 dark:border-white/10';
    const hasFiles = Array.isArray(message.attachments) && message.attachments.length > 0;

    return (
        <li id={`schedule-chat-${message.id}`} className="flex gap-2.5 group scroll-mt-2">
            <ChatAvatar name={message.authorName} photo={photo} staff={staff} />
            <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5 flex-wrap mb-0.5">
                    <span className="text-xs font-semibold text-primary-hub">{message.authorName}</span>
                    {mine && <span className="px-1.5 rounded-md text-[10px] bg-subtle text-secondary-hub border border-subtle">Você</span>}
                    <span className={cn('px-1.5 rounded-md text-[10px] border', staff ? 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-300 border-indigo-500/30' : 'bg-subtle text-muted-hub border-subtle')}>
                        {staff ? 'Gestão' : getRoleLabel(message.authorRole)}
                    </span>
                    <span className="text-[10px] text-muted-hub">{formatChatTime(message.createdAt)}</span>
                </div>
                <div className={cn('px-3 py-2 rounded-2xl border', bubble)}>
                    {message.replyTo?.id && (
                        <button
                            type="button"
                            onClick={() => onJump(message.replyTo.id)}
                            className="w-full mb-1.5 text-left border-l-4 border-strong pl-2 py-0.5 rounded-sm bg-subtle/60 hover:bg-subtle cursor-pointer"
                            title="Ir para a mensagem respondida"
                        >
                            <span className="block text-[11px] font-semibold text-secondary-hub truncate">{message.replyTo.authorName || 'Mensagem'}</span>
                            <span className="block text-[11px] text-muted-hub line-clamp-2 break-words">{message.replyTo.preview || '…'}</span>
                        </button>
                    )}
                    {message.content ? <CommentMarkdown text={message.content} /> : null}
                    {hasFiles && (
                        <div className={message.content ? 'mt-2' : ''}>
                            <AttachmentGallery attachments={message.attachments} size="sm" />
                        </div>
                    )}
                </div>
                <div className="flex items-center gap-1 mt-0.5 min-h-6">
                    {canReply && (
                        <button
                            type="button"
                            onClick={() => onReply(message)}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[11px] font-semibold text-sky-600 dark:text-sky-400 hover:bg-sky-500/10 cursor-pointer"
                        >
                            <Reply className="w-3 h-3" aria-hidden="true" /> Responder
                        </button>
                    )}
                    {canDelete && !confirming && (
                        <button
                            type="button"
                            aria-label="Excluir mensagem"
                            title="Excluir"
                            onClick={() => setConfirming(true)}
                            className="p-1 rounded-lg text-muted-hub opacity-0 group-hover:opacity-100 focus:opacity-100 hover:text-rose-600 hover:bg-subtle cursor-pointer"
                        >
                            <Trash2 className="w-3 h-3" />
                        </button>
                    )}
                    {confirming && (
                        <span className="inline-flex items-center gap-1.5 text-[11px]">
                            <span className="text-rose-600 dark:text-rose-400 font-medium">Excluir?</span>
                            <button type="button" onClick={() => setConfirming(false)} disabled={deleting} className="px-1.5 py-0.5 rounded-md text-secondary-hub hover:bg-subtle cursor-pointer">Não</button>
                            <button type="button" onClick={async () => { await onDelete(message); setConfirming(false); }} disabled={deleting} className="px-1.5 py-0.5 rounded-md text-white bg-rose-600 hover:bg-rose-500 cursor-pointer">Sim</button>
                        </span>
                    )}
                </div>
            </div>
        </li>
    );
}

/**
 * Chat de dúvidas da Escala 5x2: janela flutuante (canto inferior direito) aberta pelo botão "?" do cartão de
 * folga em Meu Desempenho. Sala única: todos veem as perguntas e as respostas, então a dúvida de um ajuda os outros.
 * "Responder" cita a mensagem; o texto aceita Markdown e prints (colar, escolher ou arrastar), como nos comentários das tarefas.
 */
export default function ScheduleChat() {
    const { currentUser } = useAuth();
    const [open, setOpen] = useState(false);
    const [seen, setSeen] = useState(loadChatSeen); // última mensagem vista (zera a bolinha do botão flutuante)
    const [messages, setMessages] = useState([]);
    const [collaborators, setCollaborators] = useState([]);
    const [loadError, setLoadError] = useState('');
    const [text, setText] = useState('');
    const [attachments, setAttachments] = useState([]);
    const [uploads, setUploads] = useState(0);
    const [replyTo, setReplyTo] = useState(null);
    const [sending, setSending] = useState(false);
    const [deleting, setDeleting] = useState(false);
    const [error, setError] = useState('');
    const [dragging, setDragging] = useState(false);
    const listRef = useRef(null);
    const areaRef = useRef(null);
    const fileRef = useRef(null);
    const stickRef = useRef(true);
    const boxRef = useRef(null);
    const [size, setSize] = useState(loadSize); // null = tamanho padrão
    const [expanded, setExpanded] = useState(false);
    const [resizing, setResizing] = useState(false);

    const persistSize = (s) => {
        try { localStorage.setItem(SIZE_KEY, JSON.stringify(s)); } catch { /* sem acesso ao armazenamento */ }
    };

    // Arrastar uma borda/canto: como a janela está ancorada embaixo à direita, puxar para cima/esquerda a amplia.
    const startResize = (e, dx, dy) => {
        if (e.button !== undefined && e.button !== 0) return;
        e.preventDefault();
        const rect = boxRef.current?.getBoundingClientRect();
        if (!rect) return;
        const start = { x: e.clientX, y: e.clientY, w: rect.width, h: rect.height };
        let last = { w: start.w, h: start.h };
        setExpanded(false);
        setResizing(true);
        const move = (ev) => {
            last = {
                w: dx ? clamp(start.w + (start.x - ev.clientX), MIN_W, maxW()) : start.w,
                h: dy ? clamp(start.h + (start.y - ev.clientY), MIN_H, maxH()) : start.h
            };
            setSize(last);
        };
        const up = () => {
            window.removeEventListener('pointermove', move);
            window.removeEventListener('pointerup', up);
            window.removeEventListener('pointercancel', up);
            setResizing(false);
            persistSize(last);
        };
        window.addEventListener('pointermove', move);
        window.addEventListener('pointerup', up);
        window.addEventListener('pointercancel', up);
    };

    const resetSize = () => { setSize(null); setExpanded(false); persistSize(null); };

    const myId = currentUser?.uid || '';
    const level = resolveAccessLevel(currentUser);
    const isStaff = level === 'gestor' || level === 'supervisor';
    const readOnly = isViewerOnly(currentUser);
    const active = Boolean(currentUser) && !currentUser.isInactive;

    useEffect(() => {
        const onOpen = () => setOpen(true);
        window.addEventListener(SCHEDULE_CHAT_OPEN_EVENT, onOpen);
        return () => window.removeEventListener(SCHEDULE_CHAT_OPEN_EVENT, onOpen);
    }, []);

    useEffect(() => {
        const onSeen = () => setSeen(loadChatSeen());
        window.addEventListener(SCHEDULE_CHAT_SEEN_EVENT, onSeen);
        return () => window.removeEventListener(SCHEDULE_CHAT_SEEN_EVENT, onSeen);
    }, []);

    useEffect(() => {
        if (!active) return undefined;
        const unsubChat = subscribeSharedCollection(
            SCHEDULE_CHAT_COLLECTION,
            (items) => { setMessages(sortChatMessages(items)); setLoadError(''); },
            {},
            () => setLoadError('Não foi possível carregar as mensagens agora.')
        );
        const unsubColabs = subscribeSharedCollection('collaborators', setCollaborators);
        return () => { unsubChat(); unsubColabs(); };
    }, [active]);

    const self = useMemo(() => ({ id: myId, name: currentUser?.name, photoURL: currentUser?.photoURL }), [myId, currentUser?.name, currentUser?.photoURL]);
    const photoOf = useCallback((m) => resolveAuthorPhoto(m, collaborators, self), [collaborators, self]);

    // Aberto: marca tudo como visto (o "?" do cartão zera a bolinha) e mantém o fim da conversa à vista
    const lastCreatedAt = messages.length ? messages[messages.length - 1].createdAt : '';
    useEffect(() => {
        if (!open || !lastCreatedAt) return;
        if (loadChatSeen() !== lastCreatedAt) {
            saveChatSeen(lastCreatedAt);
            window.dispatchEvent(new CustomEvent(SCHEDULE_CHAT_SEEN_EVENT));
        }
    }, [open, lastCreatedAt]);

    useEffect(() => {
        if (!open) return;
        const el = listRef.current;
        if (el && stickRef.current) el.scrollTop = el.scrollHeight;
    }, [open, messages.length]);

    useEffect(() => {
        if (open) {
            stickRef.current = true;
            requestAnimationFrame(() => { if (listRef.current) listRef.current.scrollTop = listRef.current.scrollHeight; });
        }
    }, [open]);

    const onScroll = () => {
        const el = listRef.current;
        if (el) stickRef.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
    };

    const jumpTo = (id) => {
        const el = document.getElementById(`schedule-chat-${id}`);
        if (!el) return;
        el.scrollIntoView({ block: 'center', behavior: 'smooth' });
        el.classList.add('ring-2', 'ring-sky-400/50', 'rounded-xl');
        setTimeout(() => el.classList.remove('ring-2', 'ring-sky-400/50', 'rounded-xl'), 1400);
    };

    const startReply = (message) => {
        setReplyTo(message);
        areaRef.current?.focus();
    };

    const addFiles = async (fileList) => {
        const files = Array.from(fileList || []);
        if (!files.length || readOnly) return;
        const problems = [];
        let count = attachments.length + uploads;
        for (const file of files) {
            const check = validatePickedFile(file, count);
            if (!check.ok) { problems.push(check.error.replace('por chamado', 'por mensagem')); continue; }
            count += 1;
            setUploads((n) => n + 1);
            try {
                const att = await uploadAttachment(file, { uid: myId, uploaderName: currentUser?.name });
                setAttachments((prev) => [...prev, att]);
            } catch (e) {
                problems.push(describeUploadError(e));
            } finally {
                setUploads((n) => n - 1);
            }
        }
        setError(problems.join(' '));
    };

    const removeAttachment = (att) => {
        setAttachments((prev) => prev.filter((a) => (a.path || a.id) !== (att.path || att.id)));
        void deleteAttachment(att);
    };

    const onPaste = (e) => {
        const files = Array.from(e.clipboardData?.files || []).filter((f) => f.type.startsWith('image/'));
        if (!files.length) return;
        e.preventDefault();
        addFiles(files);
    };

    const send = async () => {
        if (sending || uploads > 0) return;
        if (!text.trim() && attachments.length === 0) { setError('Escreva sua dúvida ou anexe um print.'); return; }
        setError('');
        setSending(true);
        try {
            const message = buildChatMessage({
                text,
                attachments,
                actor: { id: myId, name: currentUser?.name || currentUser?.displayName || 'Usuário', role: currentUser?.role || '' },
                isStaff,
                replyTo
            });
            const ref = await addDoc(collection(db, SCHEDULE_CHAT_COLLECTION), message);
            // Dúvida de colaborador: avisa a gestão no Discord (o site avisa pelo NotificationManager). Falha aqui não atrapalha o envio.
            if (!isStaff) void sendScheduleChatDm({ messageId: ref.id }).catch(() => {});
            setText('');
            setAttachments([]);
            setReplyTo(null);
            stickRef.current = true;
        } catch {
            setError('Não foi possível enviar agora. Tente de novo.');
        } finally {
            setSending(false);
        }
    };

    const remove = async (message) => {
        setDeleting(true);
        try {
            await deleteDoc(doc(db, SCHEDULE_CHAT_COLLECTION, message.id));
            if (Array.isArray(message.attachments)) message.attachments.forEach((a) => { void deleteAttachment(a); });
        } catch {
            setError('Não foi possível excluir a mensagem.');
        } finally {
            setDeleting(false);
        }
    };

    if (!active) return null;

    const unread = countUnreadChat(messages, seen, myId);
    const full = attachments.length + uploads >= ATTACHMENT_LIMITS.maxFiles;

    // Ampliado: ocupa a maior área livre; senão usa o tamanho arrastado (sempre limitado à tela)
    const boxStyle = expanded
        ? { width: 'min(64rem, calc(100vw - 2rem))', height: 'calc(100dvh - 7rem)' }
        : size
            ? { width: `min(${Math.round(size.w)}px, calc(100vw - 2rem))`, height: `min(${Math.round(size.h)}px, calc(100dvh - 7rem))` }
            : undefined;

    const launcher = !open && (
        <button
            type="button"
            data-no-gloss
            onClick={openScheduleChat}
            aria-label={unread > 0 ? `Tirar dúvidas sobre a escala 5x2 (${unread} mensagem(ns) nova(s))` : 'Tirar dúvidas sobre a escala 5x2'}
            title="Dúvidas sobre a escala 5x2"
            className="fixed bottom-7 right-21 sm:right-23 z-50 w-12 h-12 rounded-full flex items-center justify-center text-white bg-linear-to-br from-emerald-400 to-emerald-600 border border-emerald-300/60 shadow-lg shadow-emerald-600/30 opacity-50 hover:opacity-100 focus-visible:opacity-100 hover:shadow-emerald-500/50 hover:scale-105 active:scale-95 transition-[opacity,box-shadow,transform] duration-200 cursor-pointer"
        >
            <HelpCircle className="w-6 h-6" aria-hidden="true" />
            {unread > 0 && (
                <span className="absolute -top-1 -right-1 min-w-5 h-5 px-1 rounded-full bg-rose-600 text-white text-[10px] font-black flex items-center justify-center border-2 border-surface">
                    {unread > 9 ? '9+' : unread}
                </span>
            )}
        </button>
    );

    return (
        <>
        {launcher}
        <section
            ref={boxRef}
            aria-label="Chat de dúvidas da Escala 5x2"
            aria-hidden={!open}
            onKeyDown={(e) => { if (e.key === 'Escape') setOpen(false); }}
            style={boxStyle}
            className={cn(
                'fixed bottom-24 right-4 sm:right-6 z-50 bg-surface rounded-2xl shadow-2xl dark:shadow-black/60 flex flex-col overflow-hidden border border-subtle dark:border-white/10 origin-bottom-right',
                !boxStyle && 'w-[calc(100vw-2rem)] sm:w-[26rem] h-[min(38rem,calc(100dvh-7rem))]',
                resizing ? 'select-none' : 'transition-[opacity,transform] duration-200',
                open ? 'opacity-100 scale-100' : 'opacity-0 scale-95 pointer-events-none invisible'
            )}
        >
            {/* Alças de redimensionamento: borda de cima, borda da esquerda e o canto */}
            <div onPointerDown={(e) => startResize(e, false, true)} aria-hidden="true" className="absolute top-0 left-4 right-0 h-1.5 cursor-ns-resize z-10" />
            <div onPointerDown={(e) => startResize(e, true, false)} aria-hidden="true" className="absolute top-4 bottom-0 left-0 w-1.5 cursor-ew-resize z-10" />
            <div
                onPointerDown={(e) => startResize(e, true, true)}
                onDoubleClick={resetSize}
                aria-hidden="true"
                title="Arraste para ampliar (duplo clique restaura)"
                className="absolute top-0 left-0 w-4 h-4 cursor-nwse-resize z-20 touch-none"
            />

            <header className="flex items-center gap-2.5 px-4 py-3 bg-emerald-600 dark:bg-emerald-700 text-white shrink-0">
                <HelpCircle className="w-5 h-5 shrink-0" aria-hidden="true" />
                <div className="min-w-0 flex-1">
                    <h2 className="text-sm font-bold leading-tight">Dúvidas da Escala 5x2</h2>
                    <p className="text-[11px] text-emerald-50/90 leading-tight">Pergunte aqui; a gestão responde e todos acompanham.</p>
                </div>
                <button
                    type="button"
                    onClick={() => (expanded || size ? resetSize() : setExpanded(true))}
                    aria-label={expanded || size ? 'Restaurar tamanho do chat' : 'Ampliar o chat'}
                    title={expanded || size ? 'Restaurar tamanho' : 'Ampliar'}
                    className="p-1.5 rounded-lg hover:bg-white/15 cursor-pointer hidden sm:block"
                >
                    {expanded || size ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
                </button>
                <button type="button" onClick={() => setOpen(false)} aria-label="Fechar o chat" className="p-1.5 rounded-lg hover:bg-white/15 cursor-pointer">
                    <X className="w-4 h-4" />
                </button>
            </header>

            <div ref={listRef} onScroll={onScroll} className="flex-1 min-h-0 overflow-y-auto px-3.5 py-3 bg-canvas dark:bg-black/25">
                {loadError ? (
                    <p role="alert" className="flex items-start gap-1.5 text-xs text-rose-600 dark:text-rose-400 py-6 justify-center">
                        <AlertCircle className="w-3.5 h-3.5 mt-px shrink-0" aria-hidden="true" />{loadError}
                    </p>
                ) : messages.length === 0 ? (
                    <div className="h-full flex flex-col items-center justify-center text-center px-6 gap-2 text-muted-hub">
                        <HelpCircle className="w-9 h-9 text-emerald-500/60" aria-hidden="true" />
                        <p className="text-sm font-semibold text-secondary-hub">Nenhuma dúvida ainda</p>
                        <p className="text-xs">Seja o primeiro: escreva sua pergunta sobre a Escala 5x2 abaixo.</p>
                    </div>
                ) : (
                    <ul className="space-y-3.5">
                        {messages.map((m) => (
                            <MessageItem
                                key={m.id}
                                message={m}
                                mine={Boolean(myId) && m.authorId === myId}
                                photo={photoOf(m)}
                                canReply={!readOnly}
                                canDelete={isStaff || (Boolean(myId) && m.authorId === myId)}
                                deleting={deleting}
                                onReply={startReply}
                                onDelete={remove}
                                onJump={jumpTo}
                            />
                        ))}
                    </ul>
                )}
            </div>

            {readOnly ? (
                <p className="px-4 py-3 text-[11px] text-muted-hub border-t border-subtle shrink-0">Seu perfil tem acesso somente de leitura neste chat.</p>
            ) : (
                <div
                    className={cn('border-t border-subtle dark:border-white/10 p-2.5 space-y-2 shrink-0 bg-surface transition-colors', dragging && 'bg-emerald-500/5 dark:bg-emerald-500/10')}
                    onDragOver={(e) => { e.preventDefault(); if (!full) setDragging(true); }}
                    onDragLeave={() => setDragging(false)}
                    onDrop={(e) => { e.preventDefault(); setDragging(false); addFiles(e.dataTransfer?.files); }}
                >
                    {replyTo && (
                        <div className="flex items-start gap-2 border-l-4 border-sky-500 pl-2 py-0.5 bg-sky-500/5 rounded-r-lg">
                            <CornerUpLeft className="w-3.5 h-3.5 mt-0.5 text-sky-600 dark:text-sky-400 shrink-0" aria-hidden="true" />
                            <div className="min-w-0 flex-1">
                                <p className="text-[11px] font-semibold text-secondary-hub truncate">Respondendo a {replyTo.authorName}</p>
                                <p className="text-[11px] text-muted-hub line-clamp-1 break-words">{previewText(replyTo, 90)}</p>
                            </div>
                            <button type="button" onClick={() => setReplyTo(null)} aria-label="Cancelar resposta" className="p-1 rounded-md text-muted-hub hover:text-primary-hub hover:bg-subtle cursor-pointer">
                                <X className="w-3 h-3" />
                            </button>
                        </div>
                    )}

                    {(attachments.length > 0 || uploads > 0) && (
                        <div className="flex flex-wrap items-center gap-2">
                            <AttachmentGallery attachments={attachments} onRemove={removeAttachment} size="sm" />
                            {uploads > 0 && (
                                <span className="inline-flex items-center gap-1.5 text-[11px] text-muted-hub">
                                    <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" /> Enviando {uploads} arquivo(s)…
                                </span>
                            )}
                        </div>
                    )}

                    <textarea
                        ref={areaRef}
                        rows={2}
                        value={text}
                        maxLength={SCHEDULE_CHAT_MAX_LENGTH}
                        onChange={(e) => { setText(e.target.value); if (error) setError(''); }}
                        onPaste={onPaste}
                        onKeyDown={(e) => {
                            if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); send(); }
                        }}
                        aria-label="Mensagem"
                        placeholder={replyTo ? 'Escreva sua resposta…' : 'Escreva sua dúvida sobre a escala 5x2…'}
                        className="w-full p-2.5 border border-subtle rounded-xl text-sm text-primary-hub placeholder:text-muted-hub focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-none bg-canvas dark:bg-black/30 dark:border-white/15 dark:focus:border-emerald-400 resize-none leading-relaxed"
                    />

                    <FormatMarkdownButton value={text} onApply={setText} disabled={sending} compact />

                    {error && (
                        <p role="alert" className="flex items-start gap-1.5 text-[11px] text-rose-600 dark:text-rose-400">
                            <AlertCircle className="w-3.5 h-3.5 mt-px shrink-0" aria-hidden="true" />{error}
                        </p>
                    )}

                    <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                            <input ref={fileRef} type="file" accept={ACCEPT} multiple hidden onChange={(e) => { addFiles(e.target.files); e.target.value = ''; }} />
                            <button
                                type="button"
                                onClick={() => fileRef.current?.click()}
                                disabled={full || sending}
                                aria-label="Anexar print ou PDF"
                                title="Anexar print ou PDF (ou cole com Ctrl + V)"
                                className="p-2 rounded-xl border border-subtle text-secondary-hub hover:text-primary-hub hover:bg-subtle disabled:opacity-50 cursor-pointer"
                            >
                                <Paperclip className="w-4 h-4" />
                            </button>
                            <span className="text-[10px] text-muted-hub leading-tight truncate">Enter envia · Shift+Enter quebra linha · **negrito** *itálico*</span>
                        </div>
                        <button
                            type="button"
                            onClick={send}
                            disabled={sending || uploads > 0}
                            className="px-4 py-2 bg-emerald-600 dark:bg-emerald-500 hover:bg-emerald-500 dark:hover:bg-emerald-400 disabled:opacity-50 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shrink-0 cursor-pointer"
                        >
                            {sending ? <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" /> : <Send className="w-3.5 h-3.5" aria-hidden="true" />}
                            {replyTo ? 'Responder' : 'Enviar'}
                        </button>
                    </div>
                </div>
            )}
        </section>
        </>
    );
}
