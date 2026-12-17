import { describe, it, expect, beforeEach } from 'vitest';
import { generateKeyPairSync, createSign } from 'node:crypto';
import {
    DEFAULT_PROJECT_ID,
    isValidDiscordId,
    verifyFirebaseToken,
    resetJwksCache,
    normalizeBotToken,
    looksLikeBotToken,
    getBotStatus,
    resetBotStatusCache,
    toPlain,
    cleanInline,
    cleanBlock,
    buildDmContent,
    processDmRequest,
    MAX_RECIPIENTS,
    accessLevelOfDoc,
    isStaffDoc,
    isChatStaffDoc,
    isStaffUser
} from './dm.js';

const FAKE_TOKEN = 'MTIzNDU2.abcdEF.ghijKLmnop-qrst_uvw';
const PROJECT = DEFAULT_PROJECT_ID;
const NOW = Date.UTC(2026, 10, 10, 12, 0, 0);
const nowSec = Math.floor(NOW / 1000);

// -------- ferramentas de teste: chaves, token do Firebase e servidores falsos --------
const makeKey = (kid) => {
    const { publicKey, privateKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
    return { kid, privateKey, jwk: { ...publicKey.export({ format: 'jwk' }), kid, alg: 'RS256', use: 'sig' } };
};

const b64url = (input) => Buffer.from(input).toString('base64url');

const signToken = (key, claims = {}, header = {}) => {
    const h = b64url(JSON.stringify({ alg: 'RS256', typ: 'JWT', kid: key.kid, ...header }));
    const p = b64url(JSON.stringify({
        aud: PROJECT, iss: `https://securetoken.google.com/${PROJECT}`,
        sub: 'uid-gestor', email: 'gestor@empresa.com',
        iat: nowSec - 60, exp: nowSec + 3600, ...claims
    }));
    const signature = createSign('RSA-SHA256').update(`${h}.${p}`).sign(key.privateKey).toString('base64url');
    return `${h}.${p}.${signature}`;
};

const fsDoc = (fields) => ({
    fields: Object.fromEntries(Object.entries(fields).map(([k, v]) => [
        k, typeof v === 'boolean' ? { booleanValue: v } : { stringValue: String(v) }
    ]))
});

const json = (status, body) => ({ ok: status >= 200 && status < 300, status, json: async () => body });

/**
 * Fetch falso que responde às chaves do Firebase, ao Firestore e ao Discord.
 * `docs` mapeia "colecao/id" para os campos; ausente = 404.
 */
const makeFetch = ({ key, docs = {}, discord = {} }) => {
    const calls = { discord: [], firestore: [] };
    const fetchImpl = async (url, options = {}) => {
        if (url.includes('securetoken@system.gserviceaccount.com')) return json(200, { keys: [key.jwk] });

        if (url.includes('firestore.googleapis.com')) {
            const path = url.split('/documents/')[1];
            calls.firestore.push({ path, auth: options.headers?.Authorization });
            return docs[path] ? json(200, fsDoc(docs[path])) : json(404, {});
        }

        if (url.includes('discord.com/api')) {
            const body = JSON.parse(options.body);
            calls.discord.push({ url, auth: options.headers.Authorization, body });
            if (url.endsWith('/users/@me/channels')) {
                const override = discord.channel?.(body.recipient_id);
                return override || json(200, { id: `chan-${body.recipient_id}` });
            }
            const override = discord.message?.(url, body);
            return override || json(200, { id: 'msg-1' });
        }
        throw new Error(`URL inesperada no teste: ${url}`);
    };
    return { fetchImpl, calls };
};

const DISCORD_ID_ANA = '123456789012345678';
const DISCORD_ID_BIA = '223456789012345678';

const staffDocs = {
    'collaborators/uid-gestor': { role: 'Gestor' },
    'collaborators/ana': { name: 'Ana', discordUserId: DISCORD_ID_ANA, active: true },
    'collaborators/bia': { name: 'Bia', discordUserId: DISCORD_ID_BIA },
    'collaborators/caio': { name: 'Caio' } // sem vínculo
};

let key;
beforeEach(() => {
    key = key || makeKey('k1');
    resetJwksCache();
    resetBotStatusCache();
});

describe('isValidDiscordId', () => {
    it('aceita apenas IDs numéricos de 17 a 20 dígitos', () => {
        expect(isValidDiscordId('123456789012345678')).toBe(true);
        expect(isValidDiscordId(' 123456789012345678 ')).toBe(true);
        expect(isValidDiscordId('1234')).toBe(false);
        expect(isValidDiscordId('abc456789012345678')).toBe(false);
        expect(isValidDiscordId('')).toBe(false);
        expect(isValidDiscordId(undefined)).toBe(false);
    });
});

describe('verifyFirebaseToken', () => {
    it('aceita um token válido e devolve usuário e e-mail', async () => {
        const { fetchImpl } = makeFetch({ key });
        const user = await verifyFirebaseToken(signToken(key), { projectId: PROJECT, fetchImpl, now: NOW });
        expect(user).toEqual({ uid: 'uid-gestor', email: 'gestor@empresa.com' });
    });

    it('recusa token expirado, de outro projeto e de outro emissor', async () => {
        const { fetchImpl } = makeFetch({ key });
        const opts = { projectId: PROJECT, fetchImpl, now: NOW };
        await expect(verifyFirebaseToken(signToken(key, { exp: nowSec - 10 }), opts)).rejects.toThrow(/expirada/i);
        await expect(verifyFirebaseToken(signToken(key, { aud: 'outro-projeto' }), opts)).rejects.toThrow(/outro projeto/i);
        await expect(verifyFirebaseToken(signToken(key, { iss: 'https://evil.example' }), opts)).rejects.toThrow(/emissor/i);
    });

    it('recusa assinatura feita com outra chave', async () => {
        const { fetchImpl } = makeFetch({ key });
        const impostor = makeKey('k1'); // mesmo kid, chave diferente
        await expect(verifyFirebaseToken(signToken(impostor), { projectId: PROJECT, fetchImpl, now: NOW }))
            .rejects.toThrow(/assinatura/i);
    });

    it('recusa kid desconhecido, algoritmo diferente e lixo', async () => {
        const { fetchImpl } = makeFetch({ key });
        const opts = { projectId: PROJECT, fetchImpl, now: NOW };
        await expect(verifyFirebaseToken(signToken(makeKey('outro')), opts)).rejects.toThrow(/desconhecida/i);
        await expect(verifyFirebaseToken(signToken(key, {}, { alg: 'none' }), opts)).rejects.toThrow(/algoritmo/i);
        await expect(verifyFirebaseToken('isso-nao-e-um-token', opts)).rejects.toThrow();
        await expect(verifyFirebaseToken('', opts)).rejects.toThrow();
    });
});

describe('buildDmContent', () => {
    it('avaliação semanal traz a pontuação da própria pessoa e o link', () => {
        const text = buildDmContent('weekly_evaluation', { pontuacao: 142, date: '09/11/2026' }, 'https://hub.example/home?tab=my_history');
        expect(text).toContain('142 pts');
        expect(text).toContain('09/11/2026');
        expect(text).toContain('https://hub.example/home?tab=my_history');
    });

    it('feedback e 1:1 nunca trazem o conteúdo', () => {
        const feedback = buildDmContent('feedback', { comment: 'segredo' }, 'https://hub.example');
        expect(feedback).not.toContain('segredo');
        const monthly = buildDmContent('monthly_evaluation', { refMonth: '2026-10', contentMarkdown: 'segredo' }, 'https://hub.example');
        expect(monthly).toContain('10/2026');
        expect(monthly).not.toContain('segredo');
    });

    it('ignora parâmetros fora do formato esperado', () => {
        const text = buildDmContent('weekly_evaluation', { pontuacao: 'abc', date: '<script>@everyone' }, '');
        expect(text).not.toContain('script');
        expect(text).not.toContain('@everyone');
        expect(text).not.toContain('NaN');
    });

    it('evento desconhecido gera texto vazio', () => {
        expect(buildDmContent('qualquer', {}, '')).toBe('');
    });
});

describe('processDmRequest', () => {
    const env = { DISCORD_BOT_TOKEN: FAKE_TOKEN, APP_URL: 'https://hub.example/' };
    const run = async (overrides = {}, mock = {}) => {
        const { fetchImpl, calls } = makeFetch({ key, docs: staffDocs, ...mock });
        const result = await processDmRequest({
            body: { event: 'weekly_evaluation', recipients: [{ id: 'ana', params: { pontuacao: 90, date: '09/11/2026' } }] },
            idToken: signToken(key),
            env,
            fetchImpl,
            now: NOW,
            ...overrides
        });
        return { ...result, calls };
    };

    it('sem token do bot responde 503 e não chama ninguém', async () => {
        const { status, json: body, calls } = await run({ env: {} });
        expect(status).toBe(503);
        expect(body.error).toBe('bot-nao-configurado');
        expect(calls.discord).toHaveLength(0);
    });

    it('sem login válido responde 401', async () => {
        const { status, calls } = await run({ idToken: 'lixo' });
        expect(status).toBe(401);
        expect(calls.discord).toHaveLength(0);
    });

    it('evento desconhecido responde 400', async () => {
        const { status } = await run({ body: { event: 'x', recipients: [{ id: 'ana' }] } });
        expect(status).toBe(400);
    });

    it('quem não é da gestão recebe 403 e nada é enviado', async () => {
        const docs = { ...staffDocs, 'collaborators/uid-gestor': { role: 'Colaborador' } };
        const { status, calls } = await run({}, { docs });
        expect(status).toBe(403);
        expect(calls.discord).toHaveLength(0);
    });

    it('gestão envia a DM ao colaborador vinculado, com o bot e o link do site', async () => {
        const { status, json: body, calls } = await run();
        expect(status).toBe(200);
        expect(body.summary).toMatchObject({ sent: 1, noLink: 0, failed: 0 });

        const [open, message] = calls.discord;
        expect(open.body).toEqual({ recipient_id: DISCORD_ID_ANA });
        expect(open.auth).toBe(`Bot ${FAKE_TOKEN}`);
        expect(message.url).toContain('/channels/chan-123456789012345678/messages');
        expect(message.body.content).toContain('90 pts');
        expect(message.body.content).toContain('https://hub.example/home?tab=my_history');
        expect(message.body.allowed_mentions).toEqual({ parse: [] });
    });

    it('lê o Firestore com o token de quem chamou, não com credenciais próprias', async () => {
        const token = signToken(key);
        const { calls } = await run({ idToken: token });
        expect(calls.firestore.length).toBeGreaterThan(0);
        calls.firestore.forEach(c => expect(c.auth).toBe(`Bearer ${token}`));
    });

    it('colaborador sem vínculo, inexistente ou inativo não recebe e é contado à parte', async () => {
        const docs = { ...staffDocs, 'collaborators/dede': { name: 'Dedé', discordUserId: DISCORD_ID_BIA, active: false } };
        const { json: body, calls } = await run({
            body: { event: 'feedback', recipients: [{ id: 'ana' }, { id: 'caio' }, { id: 'fantasma' }, { id: 'dede' }] }
        }, { docs });
        expect(body.summary).toMatchObject({ sent: 1, noLink: 2, inactive: 1, failed: 0 });
        expect(calls.discord.filter(c => c.url.endsWith('/messages'))).toHaveLength(1);
    });

    it('DM bloqueada pelo colaborador (50007) é informada sem derrubar o restante', async () => {
        const discord = {
            message: (url) => (url.includes('chan-223456789012345678')
                ? json(403, { code: 50007, message: 'Cannot send messages to this user' })
                : null)
        };
        const { status, json: body } = await run({
            body: { event: 'feedback', recipients: [{ id: 'ana' }, { id: 'bia' }] }
        }, { discord });
        expect(status).toBe(200);
        expect(body.summary).toMatchObject({ sent: 1, blocked: 1 });
        expect(body.results.find(r => r.id === 'bia').status).toBe('dm-bloqueada');
    });

    it('token do bot recusado pelo Discord (401) responde 502', async () => {
        const discord = { channel: () => json(401, { message: '401: Unauthorized' }) };
        const { status, json: body } = await run({}, { discord });
        expect(status).toBe(502);
        expect(body.error).toBe('token-do-bot-invalido');
    });

    it('ID do Discord inválido no cadastro não chega ao Discord', async () => {
        const docs = { ...staffDocs, 'collaborators/ana': { name: 'Ana', discordUserId: 'nao-e-id' } };
        const { json: body, calls } = await run({}, { docs });
        expect(body.summary.noLink).toBe(1);
        expect(calls.discord).toHaveLength(0);
    });

    it('colaborador que desativou as notificações do bot não recebe DM', async () => {
        const docs = { ...staffDocs, 'collaborators/ana': { name: 'Ana', discordUserId: DISCORD_ID_ANA, discordDmEnabled: false } };
        const { json: body, calls } = await run({}, { docs });
        expect(body.summary).toMatchObject({ sent: 0, disabled: 1, failed: 0 });
        expect(calls.discord).toHaveLength(0);
    });

    it('exige destinatários, respeita o limite e descarta IDs com caracteres perigosos', async () => {
        expect((await run({ body: { event: 'feedback', recipients: [] } })).status).toBe(400);

        const many = Array.from({ length: MAX_RECIPIENTS + 1 }, (_, i) => ({ id: `u${i}` }));
        expect((await run({ body: { event: 'feedback', recipients: many } })).status).toBe(400);

        const unsafe = await run({ body: { event: 'feedback', recipients: [{ id: '../admins/x' }, { id: 'a/b' }] } });
        expect(unsafe.status).toBe(400);
        expect(unsafe.json.error).toBe('destinatarios-invalidos');
    });

    it('teste: qualquer usuário logado envia só para si mesmo, mesmo sem ser da gestão', async () => {
        const docs = { 'collaborators/uid-gestor': { role: 'Colaborador', name: 'Eu', discordUserId: DISCORD_ID_ANA } };
        const { status, json: body, calls } = await run({
            body: { event: 'test', recipients: [{ id: 'ana' }, { id: 'bia' }] } // ignorados no teste
        }, { docs });
        expect(status).toBe(200);
        expect(body.summary.sent).toBe(1);
        expect(calls.discord[0].body).toEqual({ recipient_id: DISCORD_ID_ANA });
        expect(calls.discord[1].body.content).toContain('Teste do Hubdesk');
    });

    it('o administrador master é tratado como gestão', async () => {
        const { status } = await run({ idToken: signToken(key, { email: 'pedrosouzactt@gmail.com' }) }, {
            docs: { ...staffDocs, 'collaborators/uid-gestor': { role: 'Colaborador' } }
        });
        expect(status).toBe(200);
    });
});

describe('token do bot: limpeza e formato', () => {
    it('remove espaços, quebras de linha, aspas e o prefixo "Bot "', () => {
        expect(normalizeBotToken(FAKE_TOKEN)).toBe(FAKE_TOKEN);
        expect(normalizeBotToken(`  ${FAKE_TOKEN}\n`)).toBe(FAKE_TOKEN);
        expect(normalizeBotToken(`"${FAKE_TOKEN}"`)).toBe(FAKE_TOKEN);
        expect(normalizeBotToken(`'${FAKE_TOKEN}'`)).toBe(FAKE_TOKEN);
        expect(normalizeBotToken(`Bot ${FAKE_TOKEN}`)).toBe(FAKE_TOKEN);
        expect(normalizeBotToken(`  "Bot ${FAKE_TOKEN}"  `)).toBe(FAKE_TOKEN);
        expect(normalizeBotToken(undefined)).toBe('');
    });

    it('só considera token o que tem as 3 partes separadas por ponto', () => {
        expect(looksLikeBotToken(FAKE_TOKEN)).toBe(true);
        expect(looksLikeBotToken('a1b2c3d4e5f6a7b8c9d0e1f2a3b4c5d6')).toBe(false); // Client Secret / Public Key
        expect(looksLikeBotToken('123456789012345678')).toBe(false);               // ID do aplicativo
        expect(looksLikeBotToken('')).toBe(false);
    });

    it('um token colado com sobras ainda funciona no envio (e é enviado limpo ao Discord)', async () => {
        const { fetchImpl, calls } = makeFetch({ key, docs: staffDocs });
        const { status } = await processDmRequest({
            body: { event: 'feedback', recipients: [{ id: 'ana' }] },
            idToken: signToken(key),
            env: { DISCORD_BOT_TOKEN: `  "Bot ${FAKE_TOKEN}"\n` },
            fetchImpl,
            now: NOW
        });
        expect(status).toBe(200);
        expect(calls.discord[0].auth).toBe(`Bot ${FAKE_TOKEN}`);
    });

    it('valor que não parece token responde 502 com o motivo, sem chamar o Discord', async () => {
        const { fetchImpl, calls } = makeFetch({ key, docs: staffDocs });
        const { status, json: body } = await processDmRequest({
            body: { event: 'feedback', recipients: [{ id: 'ana' }] },
            idToken: signToken(key),
            env: { DISCORD_BOT_TOKEN: 'a1b2c3d4e5f6a7b8c9d0e1f2a3b4c5d6' },
            fetchImpl,
            now: NOW
        });
        expect(status).toBe(502);
        expect(body).toMatchObject({ error: 'token-do-bot-invalido', reason: 'formato-invalido' });
        expect(calls.discord).toHaveLength(0);
    });

    it('token recusado pelo Discord informa o motivo "recusado"', async () => {
        const { fetchImpl } = makeFetch({ key, docs: staffDocs, discord: { channel: () => json(401, { message: '401: Unauthorized' }) } });
        const { status, json: body } = await processDmRequest({
            body: { event: 'feedback', recipients: [{ id: 'ana' }] },
            idToken: signToken(key),
            env: { DISCORD_BOT_TOKEN: FAKE_TOKEN },
            fetchImpl,
            now: NOW
        });
        expect(status).toBe(502);
        expect(body.reason).toBe('recusado');
    });
});

describe('getBotStatus', () => {
    const statusFetch = (response) => {
        const calls = [];
        const fetchImpl = async (url, options) => { calls.push({ url, options }); return response; };
        return { fetchImpl, calls };
    };

    it('sem variável: não configurado', async () => {
        expect(await getBotStatus({ env: {}, now: NOW })).toEqual({ configured: false });
    });

    it('formato inválido: não consulta o Discord', async () => {
        const { fetchImpl, calls } = statusFetch(json(200, {}));
        const status = await getBotStatus({ env: { DISCORD_BOT_TOKEN: 'segredo-sem-pontos' }, fetchImpl, now: NOW });
        expect(status).toEqual({ configured: true, valid: false, reason: 'formato-invalido' });
        expect(calls).toHaveLength(0);
    });

    it('token aceito: informa o nome do bot e não vaza o token', async () => {
        const { fetchImpl, calls } = statusFetch(json(200, { username: 'Hubdesk' }));
        const status = await getBotStatus({ env: { DISCORD_BOT_TOKEN: FAKE_TOKEN }, fetchImpl, now: NOW });
        expect(status).toEqual({ configured: true, valid: true, botName: 'Hubdesk' });
        expect(JSON.stringify(status)).not.toContain(FAKE_TOKEN);
        expect(calls[0].url).toContain('/users/@me');
        expect(calls[0].options.headers.Authorization).toBe(`Bot ${FAKE_TOKEN}`);
    });

    it('token recusado (401): valid false com o motivo', async () => {
        const { fetchImpl } = statusFetch(json(401, { message: '401: Unauthorized' }));
        expect(await getBotStatus({ env: { DISCORD_BOT_TOKEN: FAKE_TOKEN }, fetchImpl, now: NOW }))
            .toEqual({ configured: true, valid: false, reason: 'recusado' });
    });

    it('Discord fora do ar ou rede com falha: indisponível, sem cravar que o token é ruim', async () => {
        const down = statusFetch(json(500, {}));
        expect((await getBotStatus({ env: { DISCORD_BOT_TOKEN: FAKE_TOKEN }, fetchImpl: down.fetchImpl, now: NOW })).valid).toBeNull();
        resetBotStatusCache();
        const failing = async () => { throw new TypeError('offline'); };
        expect((await getBotStatus({ env: { DISCORD_BOT_TOKEN: FAKE_TOKEN }, fetchImpl: failing, now: NOW })).reason).toBe('indisponivel');
    });

    it('guarda a resposta definitiva por 60 segundos', async () => {
        const { fetchImpl, calls } = statusFetch(json(200, { username: 'Hubdesk' }));
        const env = { DISCORD_BOT_TOKEN: FAKE_TOKEN };
        await getBotStatus({ env, fetchImpl, now: NOW });
        await getBotStatus({ env, fetchImpl, now: NOW + 30 * 1000 });
        expect(calls).toHaveLength(1);
        await getBotStatus({ env, fetchImpl, now: NOW + 61 * 1000 });
        expect(calls).toHaveLength(2);
    });
});

// ----------------------------------------------------------------------------------------
// Tarefas e relatórios: DM ao solicitante quando o status muda ou chega um comentário
// ----------------------------------------------------------------------------------------
const fsValue = (v) => {
    if (typeof v === 'boolean') return { booleanValue: v };
    if (typeof v === 'number') return { integerValue: String(v) };
    if (Array.isArray(v)) return { arrayValue: { values: v.map(fsValue) } };
    if (v && typeof v === 'object') return { mapValue: { fields: Object.fromEntries(Object.entries(v).map(([k, x]) => [k, fsValue(x)])) } };
    return { stringValue: String(v) };
};
const fsRaw = (obj) => ({ fields: Object.fromEntries(Object.entries(obj).map(([k, v]) => [k, fsValue(v)])) });

describe('toPlain (Firestore REST)', () => {
    it('converte textos, números, booleanos, listas e mapas aninhados', () => {
        const plain = toPlain(fsRaw({ a: 'x', n: 3, ok: true, lista: [{ authorId: 'u1', authorName: 'Ana' }] }));
        expect(plain).toEqual({ a: 'x', n: 3, ok: true, lista: [{ authorId: 'u1', authorName: 'Ana' }] });
    });
});

describe('cleanInline', () => {
    it('tira quebras de linha e marcações do Discord e limita o tamanho', () => {
        expect(cleanInline('Linha 1\nLinha **2** `x` @here')).toBe('Linha 1 Linha 2 x @here');
        expect(cleanInline('a'.repeat(200), 20)).toHaveLength(20);
        expect(cleanInline(undefined)).toBe('');
    });
});

describe('cleanBlock', () => {
    it('mantém quebras de linha, tira crases e controles e limita tamanho e linhas', () => {
        expect(cleanBlock('a\r\nb `c`\u0007')).toBe("a\nb 'c'");
        expect(cleanBlock('x\n\n\n\ny')).toBe('x\n\ny');
        expect(cleanBlock('a'.repeat(1000), 50)).toHaveLength(50);
        expect(cleanBlock(Array.from({ length: 20 }, (_, i) => `l${i}`).join('\n'), 600, 3)).toBe('l0\nl1\nl2…');
        expect(cleanBlock(undefined)).toBe('');
    });
});

describe('buildDmContent: tarefas e relatórios', () => {
    it('status: mostra o protocolo e o novo status, sem conteúdo, e aponta para Tarefas & Relatórios', () => {
        const text = buildDmContent('report_status', { label: 'Protocolo #123', status: 'Resolvido' }, 'https://hub.example/home?tab=reports');
        expect(text).toContain('Protocolo #123');
        expect(text).toContain('**Resolvido**');
        expect(text).toContain('https://hub.example/home?tab=reports');
    });

    it('status junto com comentário avisa isso', () => {
        expect(buildDmContent('report_status', { label: 'X', status: 'Em Andamento', withComment: true }, '')).toContain('novo comentário');
        expect(buildDmContent('report_status', { label: 'X', status: 'Em Andamento' }, '')).not.toContain('novo comentário');
    });

    it('comentário: cita quem comentou e traz o texto do comentário citado', () => {
        const text = buildDmContent('report_comment', { label: 'Protocolo #9', author: 'Maria', content: 'Linha 1\nLinha 2' }, 'https://hub.example/home?tab=reports');
        expect(text).toContain('Novo comentário na sua solicitação');
        expect(text).toContain('Maria comentou.');
        expect(text).toContain('> Linha 1\n> Linha 2');
        expect(text).toContain('https://hub.example/home?tab=reports');
    });

    it('comentário para o responsável tem título próprio', () => {
        const text = buildDmContent('report_comment', { label: 'Protocolo #9', author: 'Ana', role: 'assignee', content: 'oi' }, '');
        expect(text).toContain('Novo comentário em tarefa sob sua responsabilidade');
        expect(text).toContain('> oi');
    });

    it('comentário sem texto ainda avisa que há novidade', () => {
        const text = buildDmContent('report_comment', { label: 'X', author: 'Maria' }, '');
        expect(text).toContain('Maria comentou.');
        expect(text).not.toContain('>');
    });

    it('neutraliza marcações nos textos vindos do relatório', () => {
        const text = buildDmContent('report_status', { label: '**@everyone** `x`', status: 'A_B' }, '');
        expect(text).not.toContain('**@everyone**');
    });
});

describe('processDmRequest: eventos de tarefas e relatórios', () => {
    const env = { DISCORD_BOT_TOKEN: FAKE_TOKEN, APP_URL: 'https://hub.example' };

    const reportDoc = (overrides = {}) => fsRaw({
        creatorId: 'ana', title: 'Cliente sem acesso', protocol: '2611.001', status: 'Resolvido',
        lastUpdatedBy: 'Gestor', comments: [{ authorId: 'uid-gestor', authorName: 'Gestor Silva', isStaff: true, content: 'texto do comentário' }],
        ...overrides
    });

    const run = async ({ event = 'report_status', reportId = 'rep1', report = reportDoc(), callerDocs = staffDocs, token, params } = {}) => {
        const { fetchImpl, calls } = makeFetch({ key, docs: callerDocs });
        const wrapped = async (url, options = {}) => {
            if (url.includes('/documents/critical_reports/')) {
                return report ? json(200, report) : json(404, {});
            }
            return fetchImpl(url, options);
        };
        const result = await processDmRequest({
            body: { event, reportId, params },
            idToken: token || signToken(key),
            env,
            fetchImpl: wrapped,
            now: NOW
        });
        return { ...result, calls };
    };

    it('mudança de status: gestão avisa o solicitante com protocolo, status e link de tarefas', async () => {
        const { status, json: body, calls } = await run();
        expect(status).toBe(200);
        expect(body.summary).toMatchObject({ sent: 1 });
        const message = calls.discord.find(c => c.url.endsWith('/messages'));
        expect(calls.discord[0].body).toEqual({ recipient_id: DISCORD_ID_ANA });
        expect(message.body.content).toContain('Protocolo #2611.001');
        expect(message.body.content).toContain('**Resolvido**');
        expect(message.body.content).toContain('https://hub.example/home?tab=reports');
    });

    it('sem protocolo, usa o título da solicitação', async () => {
        const { calls } = await run({ report: reportDoc({ protocol: '' }) });
        expect(calls.discord.find(c => c.url.endsWith('/messages')).body.content).toContain('Cliente sem acesso');
    });

    it('comentário: avisa quem comentou e envia o texto lido do banco', async () => {
        const { json: body, calls } = await run({ event: 'report_comment', params: { content: 'TEXTO FALSO DO NAVEGADOR' } });
        expect(body.summary.sent).toBe(1);
        const content = calls.discord.find(c => c.url.endsWith('/messages')).body.content;
        expect(content).toContain('Gestor Silva comentou');
        expect(content).toContain('> texto do comentário');
        expect(content).not.toContain('FALSO');
    });

    it('comentário: avisa o solicitante e o responsável, cada um com o seu título', async () => {
        const report = reportDoc({ assignedToId: 'bia' });
        const { json: body, calls } = await run({ event: 'report_comment', report });
        expect(body.summary.sent).toBe(2);
        const opened = calls.discord.filter(c => c.url.endsWith('/users/@me/channels')).map(c => c.body.recipient_id).sort();
        expect(opened).toEqual([DISCORD_ID_ANA, DISCORD_ID_BIA].sort());
        const texts = calls.discord.filter(c => c.url.endsWith('/messages')).map(c => c.body.content);
        expect(texts.some(t => t.includes('na sua solicitação'))).toBe(true);
        expect(texts.some(t => t.includes('sob sua responsabilidade'))).toBe(true);
        expect(texts.every(t => t.includes('texto do comentário'))).toBe(true);
    });

    it('comentário do solicitante avisa só o responsável', async () => {
        const report = reportDoc({ assignedToId: 'bia', comments: [{ authorId: 'ana', authorName: 'Ana', content: 'preciso de ajuda' }] });
        const { json: body, calls } = await run({ event: 'report_comment', report });
        expect(body.summary.sent).toBe(1);
        expect(calls.discord[0].body).toEqual({ recipient_id: DISCORD_ID_BIA });
    });

    it('comentário do responsável avisa só o solicitante', async () => {
        const report = reportDoc({ assignedToId: 'bia', comments: [{ authorId: 'bia', authorName: 'Bia', content: 'assumi' }] });
        const { json: body, calls } = await run({ event: 'report_comment', report });
        expect(body.summary.sent).toBe(1);
        expect(calls.discord[0].body).toEqual({ recipient_id: DISCORD_ID_ANA });
    });

    it('o responsável também é lido de assignedTo.id e não recebe duas DMs quando é o próprio solicitante', async () => {
        const viaMap = reportDoc({ assignedTo: { id: 'bia', name: 'Bia' } });
        expect((await run({ event: 'report_comment', report: viaMap })).json.summary.sent).toBe(2);
        const same = reportDoc({ assignedToId: 'ana' });
        expect((await run({ event: 'report_comment', report: same })).json.summary.sent).toBe(1);
    });

    it('o solicitante pode disparar o aviso do próprio comentário, mas não de status', async () => {
        const docs = { ...staffDocs, 'collaborators/uid-gestor': { role: 'Colaborador' } };
        const report = reportDoc({ creatorId: 'uid-gestor', assignedToId: 'bia', comments: [{ authorId: 'uid-gestor', authorName: 'Eu', content: 'oi' }] });
        const comment = await run({ event: 'report_comment', report, callerDocs: docs });
        expect(comment.status).toBe(200);
        expect(comment.json.summary.sent).toBe(1);
        const status = await run({ event: 'report_status', report, callerDocs: docs });
        expect(status.status).toBe(403);
    });

    it('não reenvia comentário antigo (mais de 10 minutos)', async () => {
        const old = reportDoc({ assignedToId: 'bia', comments: [{ authorId: 'uid-gestor', authorName: 'G', content: 'velho', createdAt: new Date(NOW - 11 * 60 * 1000).toISOString() }] });
        const { json: body, calls } = await run({ event: 'report_comment', report: old });
        expect(body.summary.sent).toBe(0);
        expect(calls.discord).toHaveLength(0);
        const fresh = reportDoc({ comments: [{ authorId: 'uid-gestor', authorName: 'G', content: 'novo', createdAt: new Date(NOW - 60 * 1000).toISOString() }] });
        expect((await run({ event: 'report_comment', report: fresh })).json.summary.sent).toBe(1);
    });

    it('comentário do próprio solicitante, sem responsável, não gera DM para ele mesmo', async () => {
        const report = reportDoc({ comments: [{ authorId: 'ana', authorName: 'Ana', content: 'oi' }] });
        const { json: body, calls } = await run({ event: 'report_comment', report });
        expect(body.summary.sent).toBe(0);
        expect(calls.discord).toHaveLength(0);
    });

    it('relatório sem comentários: evento de comentário não envia nada', async () => {
        const { json: body, calls } = await run({ event: 'report_comment', report: reportDoc({ comments: [] }) });
        expect(body.summary.sent).toBe(0);
        expect(calls.discord).toHaveLength(0);
    });

    it('quando o solicitante é quem fez a alteração, não envia', async () => {
        const docs = { ...staffDocs, 'collaborators/uid-gestor': { role: 'Gestor', discordUserId: DISCORD_ID_ANA } };
        const { json: body, calls } = await run({ report: reportDoc({ creatorId: 'uid-gestor' }), callerDocs: docs });
        expect(body.summary.sent).toBe(0);
        expect(calls.discord).toHaveLength(0);
    });

    it('solicitante sem Discord vinculado fica como "sem vínculo"', async () => {
        const { json: body } = await run({ report: reportDoc({ creatorId: 'caio' }) });
        expect(body.summary).toMatchObject({ sent: 0, noLink: 1 });
    });

    it('quem não é da gestão nem responsável recebe 403', async () => {
        const docs = { ...staffDocs, 'collaborators/uid-gestor': { role: 'Colaborador' } };
        const { status, calls } = await run({ callerDocs: docs });
        expect(status).toBe(403);
        expect(calls.discord).toHaveLength(0);
    });

    it('o responsável designado pode avisar mesmo sem ser da gestão', async () => {
        const docs = { ...staffDocs, 'collaborators/uid-gestor': { role: 'Colaborador' } };
        const { status, json: body } = await run({ callerDocs: docs, report: reportDoc({ assignedToId: 'uid-gestor' }) });
        expect(status).toBe(200);
        expect(body.summary.sent).toBe(1);
    });

    it('relatório inexistente responde 404 e id perigoso responde 400', async () => {
        expect((await run({ report: null })).status).toBe(404);
        expect((await run({ reportId: '../collaborators/x' })).status).toBe(400);
        expect((await run({ reportId: '' })).status).toBe(400);
    });

    it('o status e o solicitante vêm do banco, não do navegador', async () => {
        const { calls } = await run({ params: { status: 'FALSO', creatorId: 'bia', withComment: true } });
        expect(calls.discord[0].body).toEqual({ recipient_id: DISCORD_ID_ANA }); // solicitante real do relatório
        const content = calls.discord.find(c => c.url.endsWith('/messages')).body.content;
        expect(content).toContain('**Resolvido**');
        expect(content).not.toContain('FALSO');
    });

    it('lê o relatório com o token de quem chamou', async () => {
        const token = signToken(key);
        const urls = [];
        const { fetchImpl } = makeFetch({ key, docs: staffDocs });
        const spy = async (url, options = {}) => {
            if (url.includes('/documents/critical_reports/')) { urls.push(options.headers.Authorization); return json(200, reportDoc()); }
            return fetchImpl(url, options);
        };
        await processDmRequest({ body: { event: 'report_status', reportId: 'rep1' }, idToken: token, env, fetchImpl: spy, now: NOW });
        expect(urls).toEqual([`Bearer ${token}`]);
    });
});

describe('buildDmContent: convite da Agenda', () => {
    it('convida com título, data, horário, local e link da Agenda', () => {
        const text = buildDmContent('agenda_invite', {
            title: 'Treinamento Huggy', organizer: 'Pedro', date: '2026-12-10', startTime: '14:00', endTime: '15:30', location: 'Sala 2'
        }, 'https://hub.example/home?tab=agenda');
        expect(text).toContain('Pedro convidou você');
        expect(text).toContain('**Treinamento Huggy**');
        expect(text).toContain('10/12/2026 · 14:00 às 15:30');
        expect(text).toContain('Sala 2');
        expect(text).toContain('confirmar ou recusar');
        expect(text).toContain('https://hub.example/home?tab=agenda');
    });

    it('evento reagendado avisa que a confirmação foi zerada', () => {
        const text = buildDmContent('agenda_invite', { title: 'Reunião', date: '2026-12-10', startTime: '10:00', rescheduled: true }, '');
        expect(text).toContain('reagendado');
        expect(text).toContain('zerada');
    });

    it('neutraliza marcações e ignora data e hora fora do formato', () => {
        const text = buildDmContent('agenda_invite', { title: '**@everyone** `x`', date: '<script>', startTime: '99:99', organizer: '_Fulano_' }, '');
        expect(text).not.toContain('**@everyone**');
        expect(text).not.toContain('script');
        expect(text).not.toContain('99:99');
    });
});

describe('processDmRequest: convite da Agenda', () => {
    const env = { DISCORD_BOT_TOKEN: FAKE_TOKEN, APP_URL: 'https://hub.example' };
    const savedAt = new Date(NOW - 60 * 1000).toISOString();

    const agendaDoc = (overrides = {}) => fsRaw({
        title: 'Treinamento', creatorId: 'uid-gestor', creatorName: 'Gestor Silva',
        date: '2026-12-10', startTime: '14:00', endTime: '15:00', location: 'Sala 2',
        participantIds: ['ana', 'bia', 'caio'], updatedAt: savedAt, ...overrides
    });

    const run = async ({ event = {}, body = {}, callerDocs = staffDocs } = {}) => {
        const { fetchImpl, calls } = makeFetch({ key, docs: callerDocs });
        const wrapped = async (url, options = {}) => {
            if (url.includes('/documents/agenda_events/')) return event === null ? json(404, {}) : json(200, event.fields ? event : agendaDoc());
            return fetchImpl(url, options);
        };
        const result = await processDmRequest({
            body: { event: 'agenda_invite', eventId: 'ev1', recipients: [{ id: 'ana' }, { id: 'bia' }], ...body },
            idToken: signToken(key), env, fetchImpl: wrapped, now: NOW
        });
        return { ...result, calls };
    };

    it('o organizador avisa os convidados e o texto vem do evento salvo, não do navegador', async () => {
        const { status, json: res, calls } = await run({ body: { params: { title: 'TÍTULO FALSO' } } });
        expect(status).toBe(200);
        expect(res.summary).toMatchObject({ sent: 2 });
        const texts = calls.discord.filter(c => c.url.endsWith('/messages')).map(c => c.body.content);
        expect(texts).toHaveLength(2);
        texts.forEach(t => {
            expect(t).toContain('Gestor Silva convidou você');
            expect(t).toContain('**Treinamento**');
            expect(t).not.toContain('FALSO');
            expect(t).toContain('https://hub.example/home?tab=agenda');
        });
    });

    it('só avisa quem está na lista de convidados do evento', async () => {
        const { calls, json: res } = await run({ body: { recipients: [{ id: 'ana' }, { id: 'estranho' }] } });
        expect(res.summary.sent).toBe(1);
        expect(calls.discord.filter(c => c.url.endsWith('/users/@me/channels')).map(c => c.body.recipient_id)).toEqual([DISCORD_ID_ANA]);
    });

    it('quem organiza não recebe o próprio convite', async () => {
        const event = agendaDoc({ participantIds: ['uid-gestor', 'ana'] });
        const { calls } = await run({ event, body: { recipients: [{ id: 'uid-gestor' }, { id: 'ana' }] } });
        expect(calls.discord.filter(c => c.url.endsWith('/users/@me/channels'))).toHaveLength(1);
    });

    it('quem não é organizador nem da gestão recebe 403', async () => {
        const event = agendaDoc({ creatorId: 'outra-pessoa' });
        const callerDocs = { 'collaborators/uid-gestor': { role: 'Operacional' } };
        const { status, calls } = await run({ event, callerDocs });
        expect(status).toBe(403);
        expect(calls.discord).toHaveLength(0);
    });

    it('evento salvo há mais de 15 minutos não reenvia convites', async () => {
        const old = agendaDoc({ updatedAt: new Date(NOW - 20 * 60 * 1000).toISOString() });
        const { status, calls, json: res } = await run({ event: old });
        expect(status).toBe(200);
        expect(res.summary.sent).toBe(0);
        expect(calls.discord).toHaveLength(0);
    });

    it('evento inexistente responde 404 e id inseguro responde 400', async () => {
        expect((await run({ event: null })).status).toBe(404);
        expect((await run({ body: { eventId: '../admins/x' } })).status).toBe(400);
    });

    it('colaborador com o bot desativado não recebe', async () => {
        const docs = { ...staffDocs, 'collaborators/ana': { name: 'Ana', discordUserId: DISCORD_ID_ANA, discordDmEnabled: false } };
        const { json: res, calls } = await run({ callerDocs: docs, body: { recipients: [{ id: 'ana' }] } });
        expect(res.summary).toMatchObject({ sent: 0, disabled: 1 });
        expect(calls.discord).toHaveLength(0);
    });
});


describe('nível de acesso da gestão (espelha as regras do Firestore)', () => {
    it('accessLevel válido vence o cargo', () => {
        expect(accessLevelOfDoc(fsDoc({ role: 'Gestor', accessLevel: 'apoio' }))).toBe('apoio');
        expect(accessLevelOfDoc(fsDoc({ role: 'Analista', accessLevel: 'gestor' }))).toBe('gestor');
    });

    it('sem accessLevel válido deriva do cargo (admin/gestor/diretor, supervisor/noc, apoio)', () => {
        expect(accessLevelOfDoc(fsDoc({ role: ' Diretor ' }))).toBe('gestor');
        expect(accessLevelOfDoc(fsDoc({ role: 'NOC' }))).toBe('supervisor');
        expect(accessLevelOfDoc(fsDoc({ role: 'apoio', accessLevel: 'xyz' }))).toBe('apoio');
        expect(accessLevelOfDoc(fsDoc({ role: 'Analista N1' }))).toBe('colaborador');
        expect(accessLevelOfDoc(fsDoc({}))).toBe('colaborador');
    });

    it('isStaffDoc exige Supervisor/Líder ativo', () => {
        expect(isStaffDoc(fsDoc({ accessLevel: 'gestor' }))).toBe(true);
        expect(isStaffDoc(fsDoc({ accessLevel: 'supervisor', active: true }))).toBe(true);
        expect(isStaffDoc(fsDoc({ accessLevel: 'qualidade' }))).toBe(false);
        expect(isStaffDoc(fsDoc({ role: 'Gestor', accessLevel: 'colaborador' }))).toBe(false);
        expect(isStaffDoc(fsDoc({ accessLevel: 'gestor', active: false }))).toBe(false);
        expect(isStaffDoc(fsDoc({ accessLevel: 'gestor', status: 'Inativo' }))).toBe(false);
        expect(isChatStaffDoc(fsDoc({ role: 'Gestor de turno' }))).toBe(false);
    });

    it('isStaffUser aceita admins/{uid} e a conta master, e recusa o resto', async () => {
        const { fetchImpl } = makeFetch({ key: makeKey('k2'), docs: {
            'collaborators/u1': { accessLevel: 'colaborador', role: 'Gestor' },
            'collaborators/u2': { accessLevel: 'colaborador' },
            'admins/u2': { x: 'y' }
        } });
        const ctx = { idToken: 't', projectId: PROJECT, fetchImpl };
        expect(await isStaffUser({ uid: 'u1', email: '' }, ctx)).toBe(false);
        expect(await isStaffUser({ uid: 'u2', email: '' }, ctx)).toBe(true);
        expect(await isStaffUser({ uid: 'u3', email: 'pedrosouzactt@gmail.com' }, ctx)).toBe(true);
    });
});
