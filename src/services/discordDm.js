import { auth } from './firebase';
import { getWebhookConfig } from './notificationEvents';
import { getCachedCollection } from './dataCache';
import { getTaskAssignee } from '../types/request.types';

/**
 * AVISOS POR MENSAGEM DIRETA (DM) NO DISCORD
 *
 * O envio acontece na função serverless /api/notify-dm (Vercel), que guarda o token do bot.
 * Este módulo só pede o envio, mandando o login do usuário para a função validar.
 * Cada colaborador recebe a DM apenas se vinculou o próprio ID do Discord no perfil.
 */

export const DM_ENDPOINT = '/api/notify-dm';

// Passo a passo para corrigir um token recusado
export const TOKEN_HELP = 'No portal do Discord, abra o aplicativo > Bot > Reset Token e copie o token (não o Client Secret). '
    + 'Na Vercel, atualize DISCORD_BOT_TOKEN com apenas esse valor, sem aspas, sem espaços e sem o prefixo "Bot ", e faça um novo deploy.';

// ID de usuário do Discord: 17 a 20 dígitos
export const isValidDiscordId = (value) => /^\d{17,20}$/.test(String(value || '').trim());

// Tipos de aviso por DM (ordem exibida em Configurações > Notificações)
export const DM_EVENT_META = [
    { id: 'weekly_evaluation', icon: '📊', label: 'Avaliação semanal' },
    { id: 'feedback', icon: '📢', label: 'Feedback' },
    { id: 'monthly_evaluation', icon: '🎯', label: 'Avaliação 1:1 mensal' },
    { id: 'report_status', icon: '🔄', label: 'Mudança de status em tarefa/relatório (ao solicitante)' },
    { id: 'report_comment', icon: '💬', label: 'Novo comentário em tarefa/relatório (ao solicitante e ao responsável, com o texto)' },
    { id: 'agenda_invite', icon: '📅', label: 'Convite para evento da Agenda (aos convidados, para confirmar ou recusar)' },
    { id: 'agenda_reminder', icon: '⏰', label: 'Lembrete de evento da Agenda (15 min antes e no horário de início)' }
];

export const DM_EVENT_IDS = DM_EVENT_META.map(e => e.id);

export const DEFAULT_DM_CONFIG = {
    enabled: false,
    events: Object.fromEntries(DM_EVENT_IDS.map(id => [id, true]))
};

/**
 * Texto para o usuário a partir do resultado do envio.
 * Retorna null quando não há o que dizer (ex.: função indisponível fora do site publicado).
 */
export const describeDmResult = ({ event, httpStatus, error, summary, reason, linked = 0 } = {}) => {
    // Quem pergunta no chat da escala é colaborador comum: sem mensagens técnicas de envio
    if (event === 'schedule_chat') return null;
    const isTest = event === 'test';

    // DM pulada por configuração: só avisa se alguém vinculou o Discord e deixaria de receber
    if (reason === 'dm-desativado') {
        return linked > 0
            ? { type: 'warning', text: `${linked} colaborador(es) vinculou(aram) o Discord, mas o envio de DM está desativado. Em Configurações > Notificações, marque "Enviar DM aos colaboradores vinculados" e clique em "Salvar webhook".` }
            : null;
    }
    if (reason === 'evento-desmarcado') {
        return linked > 0
            ? { type: 'info', text: `Este tipo de aviso está desmarcado nas DMs (Configurações > Notificações), então ${linked} colaborador(es) vinculado(s) não receberam.` }
            : null;
    }

    if (httpStatus === 404) {
        return isTest
            ? { type: 'warning', text: 'O envio de DM só funciona no site publicado (Vercel), não no ambiente local.' }
            : null;
    }
    if (httpStatus === 503 || error === 'bot-nao-configurado') {
        return { type: 'warning', text: 'O bot do Discord ainda não está configurado no servidor (variável DISCORD_BOT_TOKEN na Vercel).' };
    }
    if (httpStatus === 401) {
        return { type: 'warning', text: 'Sessão inválida para enviar DMs. Entre novamente no sistema.' };
    }
    if (httpStatus === 403) {
        return { type: 'warning', text: 'Sem permissão para enviar avisos por DM.' };
    }
    if (httpStatus === 502 || error === 'token-do-bot-invalido') {
        return { type: 'warning', text: `O Discord recusou o token do bot. ${TOKEN_HELP}` };
    }
    if (!summary) {
        return httpStatus && httpStatus >= 400
            ? { type: 'warning', text: 'Não foi possível enviar as DMs do Discord agora.' }
            : null;
    }

    const { sent = 0, noLink = 0, inactive = 0, disabled = 0, blocked = 0, failed = 0 } = summary;

    // Tarefas e relatórios acontecem toda hora: só avisa o gestor quando a DM saiu ou deu problema
    if (String(event || '').startsWith('report_')) {
        if (blocked > 0) return { type: 'warning', text: 'Alguém envolvido na tarefa não aceita DMs no Discord e não recebeu o aviso.' };
        if (failed > 0) return { type: 'warning', text: 'Não foi possível enviar a DM a algum envolvido na tarefa (solicitante ou responsável).' };
        if (sent > 0) return { type: 'success', text: 'DM enviada no Discord (solicitante e responsável).' };
        return null;
    }

    if (isTest) {
        if (sent > 0) return { type: 'success', text: 'DM de teste enviada! Confira suas mensagens diretas no Discord.' };
        if (disabled > 0) return { type: 'warning', text: 'As notificações do bot na DM estão desativadas. Ative-as em Meu Perfil e salve antes de enviar o teste.' };
        if (noLink > 0) return { type: 'warning', text: 'Seu ID do Discord ainda não está vinculado ao perfil. Fale com a gestão para vincular.' };
        if (blocked > 0) {
            return { type: 'warning', text: 'O Discord bloqueou a DM. Entre no mesmo servidor do bot e ative "Mensagens diretas" de membros do servidor nas suas configurações de privacidade.' };
        }
        return { type: 'warning', text: 'Não foi possível enviar a DM de teste. Confira se o ID do Discord está correto.' };
    }

    const parts = [];
    if (sent > 0) parts.push(`${sent} DM(s) enviada(s)`);
    if (noLink > 0) parts.push(`${noLink} sem Discord vinculado`);
    if (blocked > 0) parts.push(`${blocked} com DMs bloqueadas`);
    if (failed > 0) parts.push(`${failed} com falha`);
    if (inactive > 0 && parts.length === 0) return null;
    if (parts.length === 0) return null;

    const type = (blocked > 0 || failed > 0) ? 'warning' : (sent > 0 ? 'success' : 'info');
    return { type, text: `Avisos por DM no Discord: ${parts.join(' • ')}.` };
};

const emitDmResult = (detail) => {
    console.info(`[DM Discord] ${detail.event}: HTTP ${detail.httpStatus ?? '-'}`, detail.summary || detail.error || '');
    try {
        if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function' && typeof CustomEvent === 'function') {
            window.dispatchEvent(new CustomEvent('HUBDESK_DM_RESULT', { detail }));
        }
    } catch {
        // sem ambiente de navegador
    }
};

// Quantos destinatários têm o Discord vinculado, usando a lista de colaboradores já carregada (sem leituras extras)
const countLinkedRecipients = (recipients) => {
    try {
        const ids = new Set(recipients.map(r => String(r.id)));
        return (getCachedCollection('collaborators') || [])
            .filter(c => ids.has(String(c.id)) && isValidDiscordId(c.discordUserId) && c.discordDmEnabled !== false).length;
    } catch {
        return 0;
    }
};

/**
 * Pede o envio de DMs. Nunca lança erro: uma falha aqui não pode atrapalhar o salvamento do item.
 * - Eventos reais (weekly_evaluation, feedback, monthly_evaluation): só saem se a gestão ativou
 *   "DM no Discord" em Configurações > Notificações e o evento está marcado.
 * - 'test': envia ao próprio usuário logado, sem depender dessa configuração.
 * @param {{ event: string, recipients?: Array<{ id: string, params?: object }> }} request
 */
export const sendDiscordDms = async ({ event, recipients = [], reportId, eventId, messageId, params }) => {
    // Pula o envio e, se alguém vinculado deixaria de receber, avisa o gestor na tela
    const skip = (reason) => {
        const linked = countLinkedRecipients(recipients);
        console.info(`[DM Discord] ${event}: não enviado (${reason}); vinculados entre os destinatários: ${linked}`);
        if (linked > 0) emitDmResult({ event, reason, linked });
        return { status: 'skipped', reason, linked };
    };

    try {
        // 'test' e 'schedule_chat' não dependem da configuração de DM da gestão (quem pergunta no chat não consegue lê-la)
        if (event !== 'test' && event !== 'schedule_chat') {
            if (!recipients.length) return { status: 'skipped', reason: 'sem-destinatarios' };
            const config = await getWebhookConfig();
            const dm = config?.dm;
            if (!dm?.enabled) return skip('dm-desativado');
            if (dm.events && dm.events[event] === false) return skip('evento-desmarcado');
        }

        const user = auth.currentUser;
        if (!user) return { status: 'skipped', reason: 'sem-login' };
        const idToken = await user.getIdToken();

        const response = await fetch(DM_ENDPOINT, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${idToken}` },
            body: JSON.stringify({
                event,
                recipients,
                ...(reportId ? { reportId } : {}),
                ...(eventId ? { eventId } : {}),
                ...(messageId ? { messageId } : {}),
                ...(params ? { params } : {})
            })
        });

        let data = {};
        try { data = await response.json(); } catch { /* corpo vazio */ }

        const detail = { event, httpStatus: response.status, error: data.error, summary: data.summary };
        emitDmResult(detail);
        return { status: response.ok ? 'done' : 'error', ...detail };
    } catch (error) {
        const detail = { event, httpStatus: 0, error: String(error?.message || error) };
        emitDmResult(detail);
        return { status: 'error', ...detail };
    }
};

/**
 * Avisa por DM os envolvidos de uma tarefa/relatório.
 *  - status: só o SOLICITANTE.
 *  - comentário: o SOLICITANTE e o RESPONSÁVEL (menos quem fez a ação); a DM leva o texto do comentário.
 * A função lê o relatório no servidor: status, protocolo, destinatários e texto nunca vêm do navegador.
 * @param {{ report: { id: string, creatorId?: string }, kind: 'status'|'comment', withComment?: boolean }} args
 *   withComment: a mudança de status veio acompanhada de um comentário (só altera o texto da DM)
 */
export const sendReportDm = async ({ report, kind, withComment = false }) => {
    const creatorId = String(report?.creatorId || '');
    const assigneeId = kind === 'comment' ? String(getTaskAssignee(report)?.id || '') : '';
    const candidates = [...new Set([creatorId, assigneeId].filter(Boolean))];
    if (!report?.id || candidates.length === 0) return { status: 'skipped', reason: 'sem-solicitante' };
    if (kind !== 'comment' && !creatorId) return { status: 'skipped', reason: 'sem-solicitante' };

    // Quem fez a ação não precisa de aviso
    const me = auth.currentUser?.uid;
    const recipients = candidates.filter(id => id !== me).map(id => ({ id })); // usado só para contar quem tem Discord vinculado
    if (recipients.length === 0) return { status: 'skipped', reason: 'proprio-autor' };

    return sendDiscordDms({
        event: kind === 'comment' ? 'report_comment' : 'report_status',
        recipients,
        reportId: report.id,
        params: withComment ? { withComment: true } : undefined
    });
};

/**
 * Avisa por DM os gestores e supervisores (com Discord vinculado) de uma nova dúvida no chat da Escala 5x2.
 * O servidor lê a mensagem e escolhe os destinatários; só vale para quem escreveu a mensagem.
 * Mensagens da própria gestão não geram aviso.
 */
export const sendScheduleChatDm = async ({ messageId }) => {
    if (!messageId) return { status: 'skipped', reason: 'sem-mensagem' };
    return sendDiscordDms({ event: 'schedule_chat', messageId });
};

/**
 * Avisa por DM os convidados de um evento da Agenda.
 * A função lê o evento no servidor (título, data, local e lista de convidados); aqui só vão os ids a avisar.
 * @param {{ eventId: string, recipientIds: string[], rescheduled?: boolean }} args
 *   rescheduled: o evento mudou de data/horário (só altera o texto da DM)
 */
export const sendAgendaInviteDm = async ({ eventId, recipientIds = [], rescheduled = false }) => {
    const me = auth.currentUser?.uid;
    const recipients = [...new Set(recipientIds.map(String))].filter(id => id && id !== me).map(id => ({ id }));
    if (!eventId || recipients.length === 0) return { status: 'skipped', reason: 'sem-destinatarios' };
    return sendDiscordDms({
        event: 'agenda_invite',
        recipients,
        eventId,
        params: rescheduled ? { rescheduled: true } : undefined
    });
};

/**
 * Estado do bot no servidor (consulta o Discord, sem enviar mensagem e sem expor segredos).
 * @returns {Promise<null|{configured:boolean, valid?:boolean|null, reason?:string, botName?:string}>}
 *   null quando a função não está disponível (ex.: ambiente local)
 */
export const fetchBotStatus = async () => {
    try {
        const response = await fetch(DM_ENDPOINT);
        if (!response.ok) return null;
        const data = await response.json();
        return {
            configured: Boolean(data.configured),
            valid: data.valid ?? null,
            reason: data.reason || '',
            botName: data.botName || ''
        };
    } catch {
        return null;
    }
};

// Texto do estado do bot para a tela de configuração
export const describeBotStatus = (status) => {
    if (!status) return { tone: 'neutral', label: 'Indisponível neste ambiente', hint: '' };
    if (!status.configured) {
        return { tone: 'warning', label: 'Falta DISCORD_BOT_TOKEN na Vercel', hint: 'Crie a variável DISCORD_BOT_TOKEN e faça um novo deploy.' };
    }
    if (status.valid === true) {
        return { tone: 'success', label: status.botName ? `Bot conectado: ${status.botName}` : 'Bot conectado', hint: '' };
    }
    if (status.reason === 'formato-invalido') {
        return { tone: 'danger', label: 'O valor configurado não parece um token de bot', hint: TOKEN_HELP };
    }
    if (status.reason === 'recusado') {
        return { tone: 'danger', label: 'Token recusado pelo Discord', hint: TOKEN_HELP };
    }
    return { tone: 'neutral', label: 'Não foi possível verificar o bot agora', hint: '' };
};
