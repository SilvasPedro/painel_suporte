/**
 * Envio de avisos por mensagem direta (DM) do Discord, por um bot.
 *
 * Roda no servidor (função serverless da Vercel), porque o token do bot é uma senha e não pode ir
 * para o navegador. Esta pasta começa com "_" para a Vercel NÃO expor estes arquivos como rotas.
 *
 * Segurança:
 *  - Quem chama precisa estar logado: o token de login do Firebase (ID token) é validado aqui,
 *    assinatura incluída, sem depender de credenciais de administrador.
 *  - Avisos de eventos (avaliação semanal, feedback, 1:1) só podem ser disparados pela gestão.
 *    O teste (event = "test") qualquer usuário logado pode enviar, mas só para si mesmo.
 *  - Os dados do destinatário (ID do Discord) são lidos do Firestore com o próprio token de quem
 *    chamou, então as regras do Firestore continuam valendo. O ID NUNCA vem do navegador.
 */

import { createPublicKey, verify as cryptoVerify } from 'node:crypto';

export const DEFAULT_PROJECT_ID = 'prodigyapp-73141';
export const DEFAULT_APP_URL = 'https://hubdesk-etecc.vercel.app';

const JWKS_URL = 'https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com';
const DISCORD_API = 'https://discord.com/api/v10';

// Níveis de acesso (collaborators/{uid}.accessLevel), os mesmos das regras do Firestore
const ACCESS_LEVELS = ['gestor', 'supervisor', 'apoio', 'colaborador', 'qualidade'];
// Níveis da gestão (Supervisor = 'gestor' e Líder = 'supervisor' no banco)
const STAFF_LEVELS = ['gestor', 'supervisor'];
const MASTER_EMAIL = 'pedrosouzactt@gmail.com';

// Eventos de tarefas/relatórios: status vai ao SOLICITANTE; comentário vai ao SOLICITANTE e ao RESPONSÁVEL.
// A função lê o relatório no Firestore (nada disso vem do navegador)
export const REPORT_EVENTS = ['report_status', 'report_comment'];
export const DM_EVENTS = ['weekly_evaluation', 'feedback', 'monthly_evaluation', ...REPORT_EVENTS, 'agenda_invite', 'schedule_chat', 'test'];
export const MAX_RECIPIENTS = 100;
const CONCURRENCY = 5;

// ID de usuário do Discord ("snowflake"): 17 a 20 dígitos
export const isValidDiscordId = (value) => /^\d{17,20}$/.test(String(value || '').trim());

// IDs de documento do Firestore aceitos (evita montar caminhos com caracteres inesperados)
const isSafeDocId = (value) => /^[A-Za-z0-9_-]{1,128}$/.test(String(value || ''));

const b64urlToBuffer = (value) => Buffer.from(String(value).replace(/-/g, '+').replace(/_/g, '/'), 'base64');

// -------------------------------------------------------------------------------------------
// Token do bot: limpeza, formato e verificação
// -------------------------------------------------------------------------------------------

/**
 * Deixa o token como o Discord espera, mesmo que tenha sido colado com sobras:
 * espaços ou quebras de linha nas pontas, aspas ao redor ou o prefixo "Bot ".
 */
export const normalizeBotToken = (raw) => String(raw || '')
    .trim()
    .replace(/^["']+|["']+$/g, '')
    .trim()
    .replace(/^Bot\s+/i, '')
    .trim();

// Token de bot tem 3 partes separadas por ponto. Client Secret, Public Key e ID do aplicativo NÃO têm.
export const looksLikeBotToken = (token) => /^[\w-]+\.[\w-]+\.[\w-]+$/.test(String(token || ''));

let botStatusCache = { at: 0, tokenKey: '', value: null };

export const resetBotStatusCache = () => { botStatusCache = { at: 0, tokenKey: '', value: null }; };

/**
 * Diz se o bot está pronto, consultando o Discord (GET /users/@me) sem enviar mensagem.
 * Não devolve segredos. Respostas definitivas ficam em cache por 60 s.
 * Retorno: { configured, valid, reason?, botName? }
 *   reason: 'formato-invalido' | 'recusado' | 'indisponivel'
 */
export const getBotStatus = async ({ env = {}, fetchImpl = fetch, now = Date.now() } = {}) => {
    const token = normalizeBotToken(env.DISCORD_BOT_TOKEN);
    if (!token) return { configured: false };
    if (!looksLikeBotToken(token)) return { configured: true, valid: false, reason: 'formato-invalido' };

    const tokenKey = token.slice(-8);
    if (botStatusCache.value && botStatusCache.tokenKey === tokenKey && now - botStatusCache.at < 60 * 1000) {
        return botStatusCache.value;
    }

    let value;
    try {
        const res = await fetchImpl(`${DISCORD_API}/users/@me`, {
            headers: { Authorization: `Bot ${token}`, 'User-Agent': `DiscordBot (${DEFAULT_APP_URL}, 1.0)` }
        });
        if (res.status === 401) {
            value = { configured: true, valid: false, reason: 'recusado' };
        } else if (res.ok) {
            const data = await res.json().catch(() => ({}));
            value = { configured: true, valid: true, botName: data.username || '' };
        } else {
            return { configured: true, valid: null, reason: 'indisponivel' };
        }
    } catch {
        return { configured: true, valid: null, reason: 'indisponivel' };
    }

    botStatusCache = { at: now, tokenKey, value };
    return value;
};

// -------------------------------------------------------------------------------------------
// Login do Firebase: validação do ID token
// -------------------------------------------------------------------------------------------

let jwksCache = { keys: null, at: 0 };

const getJwks = async (fetchImpl, now) => {
    if (jwksCache.keys && now - jwksCache.at < 60 * 60 * 1000) return jwksCache.keys;
    const res = await fetchImpl(JWKS_URL);
    if (!res.ok) throw new Error('Não foi possível obter as chaves de verificação do login.');
    const data = await res.json();
    jwksCache = { keys: data.keys || [], at: now };
    return jwksCache.keys;
};

export const resetJwksCache = () => { jwksCache = { keys: null, at: 0 }; };

export const verifyFirebaseToken = async (idToken, { projectId, fetchImpl = fetch, now = Date.now() } = {}) => {
    const parts = String(idToken || '').split('.');
    if (parts.length !== 3) throw new Error('Token de login inválido.');

    let header;
    let payload;
    try {
        header = JSON.parse(b64urlToBuffer(parts[0]).toString('utf8'));
        payload = JSON.parse(b64urlToBuffer(parts[1]).toString('utf8'));
    } catch {
        throw new Error('Token de login ilegível.');
    }
    if (header.alg !== 'RS256' || !header.kid) throw new Error('Token de login com algoritmo não aceito.');

    const keys = await getJwks(fetchImpl, now);
    const jwk = keys.find(k => k.kid === header.kid);
    if (!jwk) throw new Error('Chave do token de login desconhecida.');

    const validSignature = cryptoVerify(
        'RSA-SHA256',
        Buffer.from(`${parts[0]}.${parts[1]}`),
        createPublicKey({ key: jwk, format: 'jwk' }),
        b64urlToBuffer(parts[2])
    );
    if (!validSignature) throw new Error('Assinatura do token de login inválida.');

    const nowSec = Math.floor(now / 1000);
    if (payload.aud !== projectId) throw new Error('Token de login de outro projeto.');
    if (payload.iss !== `https://securetoken.google.com/${projectId}`) throw new Error('Emissor do token de login inválido.');
    if (!payload.sub) throw new Error('Token de login sem usuário.');
    if (!payload.exp || payload.exp <= nowSec) throw new Error('Sessão expirada. Entre novamente.');
    if (payload.iat && payload.iat > nowSec + 300) throw new Error('Token de login com data inválida.');

    return { uid: payload.sub, email: (payload.email || '').toLowerCase() };
};

// -------------------------------------------------------------------------------------------
// Firestore (REST), sempre com o token de quem chamou
// -------------------------------------------------------------------------------------------

// Converte um valor no formato REST do Firestore em valor simples (recursivo)
const fromFirestoreValue = (value) => {
    if (!value || typeof value !== 'object') return null;
    if ('stringValue' in value) return value.stringValue;
    if ('booleanValue' in value) return value.booleanValue;
    if ('integerValue' in value) return Number(value.integerValue);
    if ('doubleValue' in value) return value.doubleValue;
    if ('timestampValue' in value) return value.timestampValue;
    if ('arrayValue' in value) return (value.arrayValue.values || []).map(fromFirestoreValue);
    if ('mapValue' in value) return toPlain(value.mapValue);
    return null;
};

export const toPlain = (doc) => Object.fromEntries(
    Object.entries(doc?.fields || {}).map(([key, value]) => [key, fromFirestoreValue(value)])
);

const readString = (doc, field) => doc?.fields?.[field]?.stringValue ?? '';
const readBoolean = (doc, field) => doc?.fields?.[field]?.booleanValue;

export const getFirestoreDoc = async (path, { idToken, projectId, fetchImpl = fetch }) => {
    const res = await fetchImpl(
        `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/${path}`,
        { headers: { Authorization: `Bearer ${idToken}` } }
    );
    if (res.status === 404) return null;
    if (!res.ok) {
        const error = new Error(`Firestore respondeu ${res.status}`);
        error.status = res.status;
        throw error;
    }
    return res.json();
};

// Lista os documentos de uma coleção (com paginação), sempre com o token de quem chamou
export const listFirestoreDocs = async (collection, { idToken, projectId, fetchImpl = fetch }, maxPages = 5) => {
    const docs = [];
    let pageToken = '';
    for (let page = 0; page < maxPages; page += 1) {
        const res = await fetchImpl(
            `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/${collection}?pageSize=300${pageToken ? `&pageToken=${encodeURIComponent(pageToken)}` : ''}`,
            { headers: { Authorization: `Bearer ${idToken}` } }
        );
        if (!res.ok) {
            const error = new Error(`Firestore respondeu ${res.status}`);
            error.status = res.status;
            throw error;
        }
        const data = await res.json();
        (data.documents || []).forEach(d => docs.push(d));
        pageToken = data.nextPageToken || '';
        if (!pageToken) break;
    }
    return docs;
};

// Nível de acesso do cadastro. Espelha as regras do Firestore (accessLevel/roleFallback):
// usa o campo accessLevel quando válido; sem ele, deriva do cargo (texto livre, sem diferenciar maiúsculas).
export const accessLevelOfDoc = (doc) => {
    const level = readString(doc, 'accessLevel');
    if (ACCESS_LEVELS.includes(level)) return level;
    const role = readString(doc, 'role').trim().toLowerCase();
    if (['admin', 'gestor', 'diretor'].includes(role)) return 'gestor';
    if (['supervisor', 'noc'].includes(role)) return 'supervisor';
    if (role === 'apoio') return 'apoio';
    return 'colaborador';
};

// Cadastro ativo: não está com active=false nem status "Inativo" (mesma regra das regras e do AuthContext)
export const isActiveColabDoc = (doc) =>
    readBoolean(doc, 'active') !== false && readString(doc, 'status').trim().toLowerCase() !== 'inativo';

// Gestão ativa (Supervisor ou Líder) pelo nível de acesso, nunca só pelo cargo digitado
export const isStaffDoc = (doc) => isActiveColabDoc(doc) && STAFF_LEVELS.includes(accessLevelOfDoc(doc));

// Quem acompanha o chat de dúvidas: a gestão ativa
export const isChatStaffDoc = (doc) => isStaffDoc(doc);

// A pessoa é da gestão? Mesma regra do Firestore (isStaffAdmin): conta master, nível de acesso
// Supervisor/Líder com cadastro ativo, ou documento em admins/{uid}.
export const isStaffUser = async ({ uid, email }, ctx) => {
    if (email && email === MASTER_EMAIL) return true;
    const colab = await getFirestoreDoc(`collaborators/${uid}`, ctx).catch(() => null);
    if (colab && isStaffDoc(colab)) return true;
    const admin = await getFirestoreDoc(`admins/${uid}`, ctx).catch(() => null);
    return Boolean(admin);
};

// -------------------------------------------------------------------------------------------
// Mensagens
// -------------------------------------------------------------------------------------------

// Texto de uma linha, sem marcações do Discord, com tamanho limitado
export const cleanInline = (value, max = 80) => {
    // caracteres de controle (quebras de linha, tabulações...) viram espaço
    const flat = Array.from(String(value || '')).map(ch => (ch.charCodeAt(0) < 32 || ch.charCodeAt(0) === 127 ? ' ' : ch)).join('');
    const text = flat.replace(/[*_~`|>]/g, '').replace(/\s+/g, ' ').trim();
    return text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text;
};

// Texto de várias linhas para citar na DM: sem caracteres de controle, sem crases, limitado em linhas e tamanho
export const cleanBlock = (value, maxChars = 600, maxLines = 10) => {
    const text = Array.from(String(value || '').replace(/\r\n?/g, '\n'))
        .map(ch => (ch === '\n' ? ch : (ch.charCodeAt(0) < 32 || ch.charCodeAt(0) === 127 ? ' ' : ch)))
        .join('')
        .replace(/`/g, "'")
        .replace(/[ \t]+\n/g, '\n')
        .replace(/\n{3,}/g, '\n\n')
        .trim();
    let cut = text.length > maxChars ? `${text.slice(0, maxChars - 1).trimEnd()}…` : text;
    const lines = cut.split('\n');
    if (lines.length > maxLines) cut = `${lines.slice(0, maxLines).join('\n').trimEnd()}…`;
    return cut;
};

const safeDate = (value) => (/^[\d/-]{1,10}$/.test(String(value || '')) ? String(value) : '');

// "2026-12-10" -> "10/12/2026"
const formatDateBR = (value) => {
    const match = safeDate(value).match(/^(\d{4})-(\d{2})-(\d{2})$/);
    return match ? `${match[3]}/${match[2]}/${match[1]}` : '';
};

// Só aceita HH:MM (nada de texto livre na mensagem)
const safeTime = (value) => (/^([01]\d|2[0-3]):[0-5]\d$/.test(String(value || '')) ? String(value) : '');

// "2026-11" -> "11/2026"
const formatMonth = (value) => {
    const v = safeDate(value);
    const match = v.match(/^(\d{4})-(\d{2})$/);
    return match ? `${match[2]}/${match[1]}` : v;
};

/**
 * Texto da DM. Como é uma mensagem privada, pode trazer dados da própria pessoa (ex.: pontuação),
 * mas nunca o conteúdo de feedbacks ou de avaliações 1:1.
 */
export const buildDmContent = (event, params = {}, link = '') => {
    const where = link ? `\nAbra o Hubdesk: ${link}` : '';
    switch (event) {
        case 'weekly_evaluation': {
            const date = safeDate(params.date);
            const score = Number(params.pontuacao);
            const scoreText = Number.isFinite(score) ? ` Pontuação: **${score} pts**.` : '';
            return `📊 **Nova avaliação semanal**\nSua avaliação${date ? ` da semana (${date})` : ' da semana'} foi lançada.${scoreText}${where}`;
        }
        case 'feedback':
            return `📢 **Novo feedback**\nVocê recebeu um novo feedback. Abra o Hubdesk para ler.${where}`;
        case 'monthly_evaluation': {
            const month = formatMonth(params.refMonth);
            return `🎯 **Novo 1:1 mensal disponível**\nSeu alinhamento${month ? ` de ${month}` : ' mensal'} foi registrado. Abra para ler e confirmar ciência.${where}`;
        }
        case 'report_status': {
            const label = cleanInline(params.label, 90);
            const status = cleanInline(params.status, 30);
            const extra = params.withComment ? ' O andamento veio com um novo comentário.' : '';
            return `🔄 **Atualização na sua solicitação**\n${label ? `${label}\n` : ''}Novo status: **${status || 'atualizado'}**.${extra}${where}`;
        }
        case 'report_comment': {
            const label = cleanInline(params.label, 90);
            const author = cleanInline(params.author, 40);
            const title = params.role === 'assignee'
                ? '💬 **Novo comentário em tarefa sob sua responsabilidade**'
                : '💬 **Novo comentário na sua solicitação**';
            const body = cleanBlock(params.content);
            const quoted = body ? `\n${body.split('\n').map(line => `> ${line}`).join('\n')}\n` : '';
            const who = author ? `${author} comentou.` : 'Há um novo comentário.';
            return `${title}\n${label ? `${label}\n` : ''}${who}${quoted}${quoted ? '' : ' '}Abra o Hubdesk para responder.${where}`;
        }
        case 'agenda_invite': {
            const title = cleanInline(params.title, 100) || 'Evento';
            const organizer = cleanInline(params.organizer, 40);
            const date = formatDateBR(params.date);
            const start = safeTime(params.startTime);
            const end = safeTime(params.endTime);
            const place = cleanInline(params.location, 80);
            const when = [date, start ? (end ? `${start} às ${end}` : start) : ''].filter(Boolean).join(' · ');
            const details = `${when ? `\n🗓️ ${when}` : ''}${place ? `\n📍 ${place}` : ''}`;
            if (params.rescheduled) {
                return `📅 **Evento reagendado no Hubdesk**\n**${title}** mudou de data ou horário.${details}\nSua confirmação anterior foi zerada: entre na tela **Agenda** do Hubdesk para **confirmar ou recusar** novamente.${where}`;
            }
            const who = organizer ? `${organizer} convidou você` : 'Você foi convidado(a)';
            return `📅 **Convite para evento marcado pelo Hubdesk**\n${who} para **${title}**.${details}\nEntre na tela **Agenda** do Hubdesk para **confirmar ou recusar** sua presença.${where}`;
        }
        case 'agenda_reminder': {
            const title = cleanInline(params.title, 100) || 'Evento';
            const date = formatDateBR(params.date);
            const start = safeTime(params.startTime);
            const end = safeTime(params.endTime);
            const place = cleanInline(params.location, 80);
            const minutes = Math.round(Number(params.minutes));
            const when = [date, start ? (end ? `${start} às ${end}` : start) : ''].filter(Boolean).join(' · ');
            const details = `${when ? `\n🗓️ ${when}` : ''}${place ? `\n📍 ${place}` : ''}`;
            if (Number.isFinite(minutes) && minutes > 0) {
                return `⏰ **Lembrete: seu evento começa em ${minutes} ${minutes === 1 ? 'minuto' : 'minutos'}**\n**${title}**${details}${where}`;
            }
            return `🔔 **Seu evento começa agora**\n**${title}**${details}${where}`;
        }
        case 'schedule_chat': {
            const author = cleanInline(params.author, 40) || 'Um colaborador';
            const body = cleanBlock(params.content, 500, 8);
            const quoted = body ? `\n${body.split('\n').map(line => `> ${line}`).join('\n')}\n` : '\n';
            return `❓ **Nova dúvida no chat da Escala 5x2**\n${author} perguntou:${quoted}Abra o Hubdesk para responder.${where}`;
        }
        case 'test':
            return '✅ **Teste do Hubdesk**\nSe você recebeu esta mensagem, os avisos por mensagem direta estão funcionando para a sua conta.';
        default:
            return '';
    }
};

// -------------------------------------------------------------------------------------------
// Discord
// -------------------------------------------------------------------------------------------

const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

const discordRequest = async (path, body, { token, fetchImpl }) => {
    const send = () => fetchImpl(`${DISCORD_API}${path}`, {
        method: 'POST',
        headers: {
            Authorization: `Bot ${token}`,
            'Content-Type': 'application/json',
            'User-Agent': `DiscordBot (${DEFAULT_APP_URL}, 1.0)`
        },
        body: JSON.stringify(body)
    });

    let res = await send();
    if (res.status === 429) {
        // Limite de requisições do Discord: espera o tempo indicado (até 2 s) e tenta uma vez mais
        let wait = 1000;
        try { wait = Math.min(2000, Math.ceil(((await res.json()).retry_after || 1) * 1000)); } catch { /* usa o padrão */ }
        await sleep(wait);
        res = await send();
    }

    let data = {};
    try { data = await res.json(); } catch { /* corpo vazio */ }
    return { ok: res.ok, status: res.status, code: data.code, data };
};

/**
 * Envia uma DM. Resultado: 'enviado' | 'dm-bloqueada' | 'id-invalido' | 'token-invalido' | 'erro'
 */
export const sendDiscordDm = async (discordUserId, content, ctx) => {
    const channel = await discordRequest('/users/@me/channels', { recipient_id: discordUserId }, ctx);
    if (!channel.ok) {
        if (channel.status === 401) return 'token-invalido';
        if (channel.code === 10013 || channel.code === 50035) return 'id-invalido';
        return 'erro';
    }

    // allowed_mentions vazio: a mensagem nunca marca ninguém
    const message = await discordRequest(`/channels/${channel.data.id}/messages`, { content, allowed_mentions: { parse: [] } }, ctx);
    if (message.ok) return 'enviado';
    if (message.code === 50007) return 'dm-bloqueada'; // a pessoa não aceita DMs de membros do servidor
    if (message.status === 401) return 'token-invalido';
    return 'erro';
};

// -------------------------------------------------------------------------------------------
// Fluxo completo
// -------------------------------------------------------------------------------------------

const runWithConcurrency = async (items, limit, worker) => {
    const results = new Array(items.length);
    let next = 0;
    const runners = Array.from({ length: Math.min(limit, items.length) }, async () => {
        while (next < items.length) {
            const index = next++;
            results[index] = await worker(items[index], index);
        }
    });
    await Promise.all(runners);
    return results;
};

const summarize = (results) => {
    const summary = { sent: 0, noLink: 0, inactive: 0, disabled: 0, blocked: 0, failed: 0 };
    for (const r of results) {
        if (r.status === 'enviado') summary.sent++;
        else if (r.status === 'sem-vinculo') summary.noLink++;
        else if (r.status === 'inativo') summary.inactive++;
        else if (r.status === 'desativado') summary.disabled++;
        else if (r.status === 'dm-bloqueada') summary.blocked++;
        else summary.failed++;
    }
    return summary;
};

/**
 * Processa um pedido de envio e devolve { status, json }, sem depender de req/res (testável).
 */
export const processDmRequest = async ({ body, idToken, env = {}, fetchImpl = fetch, origin = '', now = Date.now() }) => {
    const token = normalizeBotToken(env.DISCORD_BOT_TOKEN);
    if (!token) return { status: 503, json: { error: 'bot-nao-configurado' } };
    // Valor que nem tem cara de token (ex.: Client Secret): evita chamadas que o Discord vai recusar
    if (!looksLikeBotToken(token)) return { status: 502, json: { error: 'token-do-bot-invalido', reason: 'formato-invalido' } };

    const projectId = env.FIREBASE_PROJECT_ID || env.VITE_FIREBASE_PROJECT_ID || DEFAULT_PROJECT_ID;

    let caller;
    try {
        caller = await verifyFirebaseToken(idToken, { projectId, fetchImpl, now });
    } catch (error) {
        return { status: 401, json: { error: 'nao-autenticado', message: error.message } };
    }

    const event = body?.event;
    if (!DM_EVENTS.includes(event)) return { status: 400, json: { error: 'evento-invalido' } };

    const firestoreCtx = { idToken, projectId, fetchImpl };

    // Teste: só para si mesmo. Eventos reais: só a gestão. Relatórios: gestão, responsável (e o solicitante, nos comentários).
    let recipients;
    if (REPORT_EVENTS.includes(event)) {
        const reportId = body?.reportId;
        if (!isSafeDocId(reportId)) return { status: 400, json: { error: 'relatorio-invalido' } };

        let reportDoc;
        try {
            reportDoc = await getFirestoreDoc(`critical_reports/${reportId}`, firestoreCtx);
        } catch (error) {
            return { status: error.status === 403 ? 403 : 502, json: { error: error.status === 403 ? 'sem-permissao' : 'falha-ao-ler-relatorio' } };
        }
        if (!reportDoc) return { status: 404, json: { error: 'relatorio-nao-encontrado' } };

        const report = toPlain(reportDoc);
        const creatorId = String(report.creatorId || '');
        const assigneeRaw = report.assignedToId || report.assigned_to
            || (report.assignedTo && typeof report.assignedTo === 'object' ? (report.assignedTo.id || report.assignedTo.uid) : '');
        const assigneeId = String(assigneeRaw || '');
        const isAssignee = Boolean(assigneeId) && assigneeId === caller.uid;
        const isCreator = Boolean(creatorId) && creatorId === caller.uid;
        // Comentário: o solicitante também comenta na própria tarefa. Status: só responsável ou gestão.
        const mayNotify = isAssignee || (event === 'report_comment' && isCreator);
        if (!mayNotify && !(await isStaffUser(caller, firestoreCtx))) return { status: 403, json: { error: 'sem-permissao' } };

        const nothingToDo = { status: 200, json: { event, summary: summarize([]), results: [] } };
        const comments = Array.isArray(report.comments) ? report.comments : [];
        const lastComment = comments[comments.length - 1] || null;
        const label = report.protocol ? `Protocolo #${report.protocol}` : (report.title || 'Sua solicitação');

        if (event === 'report_comment') {
            if (!lastComment) return nothingToDo;
            // Evita reenviar um comentário antigo: só avisa comentários de até 10 minutos atrás
            const sentAt = Date.parse(String(lastComment.createdAt || ''));
            if (Number.isFinite(sentAt) && now - sentAt > 10 * 60 * 1000) return nothingToDo;

            // Quem escreveu o comentário (e quem pediu o envio) não recebe o próprio aviso
            const skip = new Set([caller.uid, String(lastComment.authorId || '')]);
            const targets = [];
            if (isSafeDocId(creatorId) && !skip.has(creatorId)) targets.push({ id: creatorId, role: 'requester' });
            if (isSafeDocId(assigneeId) && !skip.has(assigneeId) && assigneeId !== creatorId) targets.push({ id: assigneeId, role: 'assignee' });
            if (targets.length === 0) return nothingToDo;

            recipients = targets.map(t => ({
                id: t.id,
                params: {
                    label,
                    role: t.role,
                    author: lastComment.authorName || report.lastUpdatedBy || '',
                    content: String(lastComment.content || '')
                }
            }));
        } else {
            // Status: avisa o solicitante, a menos que ele mesmo tenha feito a alteração
            if (!isSafeDocId(creatorId) || creatorId === caller.uid) return nothingToDo;
            const clientParams = body?.params && typeof body.params === 'object' ? body.params : {};
            recipients = [{
                id: creatorId,
                params: {
                    label,
                    status: report.status || '',
                    author: lastComment?.authorName || report.lastUpdatedBy || '',
                    withComment: clientParams.withComment === true // só muda o texto da mensagem
                }
            }];
        }
    } else if (event === 'agenda_invite') {
        // O evento é lido no servidor: título, data, local e quem pode receber nunca vêm do navegador
        const eventId = body?.eventId;
        if (!isSafeDocId(eventId)) return { status: 400, json: { error: 'evento-agenda-invalido' } };

        let eventDoc;
        try {
            eventDoc = await getFirestoreDoc(`agenda_events/${eventId}`, firestoreCtx);
        } catch (error) {
            return { status: error.status === 403 ? 403 : 502, json: { error: error.status === 403 ? 'sem-permissao' : 'falha-ao-ler-evento' } };
        }
        if (!eventDoc) return { status: 404, json: { error: 'evento-agenda-nao-encontrado' } };

        const agenda = toPlain(eventDoc);
        const isOrganizer = String(agenda.creatorId || '') === caller.uid;
        if (!isOrganizer && !(await isStaffUser(caller, firestoreCtx))) return { status: 403, json: { error: 'sem-permissao' } };

        const nothingToDo = { status: 200, json: { event, summary: summarize([]), results: [] } };
        // Evita reenviar convites antigos: só vale logo depois de salvar o evento
        const savedAt = Date.parse(String(agenda.updatedAt || ''));
        if (!Number.isFinite(savedAt) || now - savedAt > 15 * 60 * 1000) return nothingToDo;

        // Só recebe quem está de fato na lista de convidados do evento (a lista do navegador apenas filtra)
        const invited = new Set((Array.isArray(agenda.participantIds) ? agenda.participantIds : []).map(String));
        const wanted = new Set((Array.isArray(body?.recipients) ? body.recipients : []).map(r => String(r?.id)));
        const targets = [...invited].filter(id => wanted.has(id) && isSafeDocId(id) && id !== caller.uid);
        if (targets.length === 0) return nothingToDo;
        if (targets.length > MAX_RECIPIENTS) return { status: 400, json: { error: 'destinatarios-demais', max: MAX_RECIPIENTS } };

        const clientParams = body?.params && typeof body.params === 'object' ? body.params : {};
        const shared = {
            title: agenda.title || '',
            date: agenda.date || '',
            startTime: agenda.startTime || '',
            endTime: agenda.endTime || '',
            location: agenda.location || '',
            organizer: agenda.creatorName || '',
            rescheduled: clientParams.rescheduled === true // só muda o texto da mensagem
        };
        recipients = targets.map(id => ({ id, params: shared }));
    } else if (event === 'schedule_chat') {
        // A mensagem é lida no servidor: autor, texto e destinatários (gestores/supervisores) nunca vêm do navegador
        const messageId = body?.messageId;
        if (!isSafeDocId(messageId)) return { status: 400, json: { error: 'mensagem-invalida' } };

        let messageDoc;
        try {
            messageDoc = await getFirestoreDoc(`schedule_5x2_chat/${messageId}`, firestoreCtx);
        } catch (error) {
            return { status: error.status === 403 ? 403 : 502, json: { error: error.status === 403 ? 'sem-permissao' : 'falha-ao-ler-mensagem' } };
        }
        if (!messageDoc) return { status: 404, json: { error: 'mensagem-nao-encontrada' } };

        const nothingToDo = { status: 200, json: { event, summary: summarize([]), results: [] } };
        const message = toPlain(messageDoc);
        // Só quem escreveu a mensagem pede o aviso, e só logo depois de enviá-la
        if (String(message.authorId || '') !== caller.uid) return { status: 403, json: { error: 'sem-permissao' } };
        const sentAt = Date.parse(String(message.createdAt || ''));
        if (!Number.isFinite(sentAt) || now - sentAt > 10 * 60 * 1000) return nothingToDo;

        // Mensagem da própria gestão não gera aviso à gestão
        if (message.isStaff === true || (await isStaffUser(caller, firestoreCtx))) return nothingToDo;

        let colabDocs;
        try {
            colabDocs = await listFirestoreDocs('collaborators', firestoreCtx);
        } catch {
            return { status: 502, json: { error: 'falha-ao-listar-gestao' } };
        }
        const shared = { author: message.authorName || '', content: String(message.content || '') };
        recipients = colabDocs
            .filter(d => isChatStaffDoc(d))
            .map(d => String(d.name || '').split('/').pop())
            .filter(id => isSafeDocId(id) && id !== caller.uid)
            .slice(0, MAX_RECIPIENTS)
            .map(id => ({ id, params: shared }));
        if (recipients.length === 0) return nothingToDo;
    } else if (event === 'test') {
        recipients = [{ id: caller.uid, params: {} }];
    } else {
        if (!(await isStaffUser(caller, firestoreCtx))) return { status: 403, json: { error: 'sem-permissao' } };
        const raw = Array.isArray(body?.recipients) ? body.recipients : [];
        if (raw.length === 0) return { status: 400, json: { error: 'sem-destinatarios' } };
        if (raw.length > MAX_RECIPIENTS) return { status: 400, json: { error: 'destinatarios-demais', max: MAX_RECIPIENTS } };
        recipients = raw
            .filter(r => isSafeDocId(r?.id))
            .map(r => ({ id: String(r.id), params: r.params && typeof r.params === 'object' ? r.params : {} }));
        if (recipients.length === 0) return { status: 400, json: { error: 'destinatarios-invalidos' } };
    }

    const appUrl = (env.APP_URL || origin || DEFAULT_APP_URL).replace(/\/+$/, '');
    const tab = REPORT_EVENTS.includes(event) ? 'reports' : (event === 'agenda_invite' ? 'agenda' : (event === 'schedule_chat' ? 'my_dashboard' : 'my_history'));
    const link = `${appUrl}/home?tab=${tab}`;
    const discordCtx = { token, fetchImpl };

    let tokenRejected = false;
    const results = await runWithConcurrency(recipients, CONCURRENCY, async (recipient) => {
        if (tokenRejected) return { id: recipient.id, status: 'erro' };
        try {
            const colab = await getFirestoreDoc(`collaborators/${recipient.id}`, firestoreCtx);
            if (!colab) return { id: recipient.id, status: 'sem-vinculo' };
            if (readBoolean(colab, 'active') === false) return { id: recipient.id, status: 'inativo' };

            const discordUserId = readString(colab, 'discordUserId').trim();
            if (!isValidDiscordId(discordUserId)) return { id: recipient.id, status: 'sem-vinculo' };
            // O próprio colaborador pode desligar o bot em Meu Perfil (ausente = ligado)
            if (readBoolean(colab, 'discordDmEnabled') === false) return { id: recipient.id, status: 'desativado' };

            const status = await sendDiscordDm(discordUserId, buildDmContent(event, recipient.params, link), discordCtx);
            if (status === 'token-invalido') tokenRejected = true;
            return { id: recipient.id, status };
        } catch {
            return { id: recipient.id, status: 'erro' };
        }
    });

    if (tokenRejected) return { status: 502, json: { error: 'token-do-bot-invalido', reason: 'recusado' } };
    return { status: 200, json: { event, summary: summarize(results), results } };
};
