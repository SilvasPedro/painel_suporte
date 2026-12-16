import { pickCommentAttachments } from './reportTimeline';

/**
 * Chat de dúvidas da Escala 5x2: uma sala única, visível para todos os usuários logados.
 * Cada mensagem é um documento em `schedule_5x2_chat`; "Responder" grava uma referência (`replyTo`)
 * com o autor e um trecho da mensagem respondida, então a conversa se entende sem abrir um tópico.
 */

/** Chave geral do chat de dúvidas da Escala 5x2. Desativado em v5.1.3: sem botão "?", sem janela e sem avisos. Para reativar, volte para true. */
export const SCHEDULE_CHAT_ENABLED = false;
export const SCHEDULE_CHAT_COLLECTION = 'schedule_5x2_chat';
/** Evento da janela que abre o chat flutuante (qualquer tela pode disparar). */
export const SCHEDULE_CHAT_OPEN_EVENT = 'HUBDESK_OPEN_SCHEDULE_CHAT';
/** Evento disparado quando o chat marca as mensagens como vistas (o "?" do cartão recalcula a bolinha). */
export const SCHEDULE_CHAT_SEEN_EVENT = 'HUBDESK_SCHEDULE_CHAT_SEEN';
export const SCHEDULE_CHAT_MAX_LENGTH = 1500;
export const SCHEDULE_CHAT_WINDOW = 150;         // mensagens mais recentes carregadas
export const REPLY_PREVIEW_LENGTH = 140;
const SEEN_KEY = 'hubdesk_schedule_chat_seen';

/** Abre o chat flutuante. */
export const openScheduleChat = () => {
    if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent(SCHEDULE_CHAT_OPEN_EVENT));
};

/** Texto curto de uma mensagem, sem quebras e sem marcas de Markdown, para o trecho da resposta. */
export const previewText = (message, max = REPLY_PREVIEW_LENGTH) => {
    const clean = String(message?.content || '')
        .replace(/[*_`~>#+]|\[(.*?)\]\(.*?\)/g, (m, link) => link || '')
        .replace(/\s+/g, ' ')
        .trim();
    const base = clean || (Array.isArray(message?.attachments) && message.attachments.length ? 'Anexo' : '');
    return base.length > max ? `${base.slice(0, max - 1).trimEnd()}…` : base;
};

/** Documento gravado: texto (até 1500 caracteres), anexos já enviados ao Storage e a resposta a outra mensagem. */
export const buildChatMessage = ({ text, attachments = [], actor = {}, isStaff = false, replyTo = null, now = new Date() }) => {
    const files = pickCommentAttachments(attachments);
    return {
        authorId: String(actor.id || ''),
        authorName: String(actor.name || 'Usuário'),
        authorRole: String(actor.role || ''),
        isStaff: Boolean(isStaff),
        content: String(text || '').trim().slice(0, SCHEDULE_CHAT_MAX_LENGTH),
        ...(files.length ? { attachments: files } : {}),
        ...(replyTo?.id ? {
            replyTo: { id: String(replyTo.id), authorName: String(replyTo.authorName || ''), preview: previewText(replyTo) }
        } : {}),
        createdAt: now.toISOString()
    };
};

/** Mais antigas primeiro (a conversa rola para baixo). */
export const sortChatMessages = (messages) => [...(Array.isArray(messages) ? messages : [])]
    .filter((m) => m && (m.content || (Array.isArray(m.attachments) && m.attachments.length)))
    .sort((a, b) => String(a.createdAt || '').localeCompare(String(b.createdAt || '')));

/** Mensagens de outras pessoas mais novas que a última visita (ISO). */
export const countUnreadChat = (messages, seenIso, myId) => (Array.isArray(messages) ? messages : [])
    .filter((m) => m?.authorId !== myId && String(m?.createdAt || '') > String(seenIso || '')).length;

export const loadChatSeen = () => {
    try { return localStorage.getItem(SEEN_KEY) || ''; } catch { return ''; }
};

export const saveChatSeen = (iso) => {
    try { localStorage.setItem(SEEN_KEY, iso); } catch { /* sem acesso ao armazenamento */ }
};

/** Hora do dia para mensagens de hoje; data + hora para as mais antigas. */
export const formatChatTime = (iso, now = new Date()) => {
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return '';
    const sameDay = date.toDateString() === now.toDateString();
    return sameDay
        ? date.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
        : date.toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
};
