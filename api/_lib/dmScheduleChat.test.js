import { describe, it, expect, beforeEach } from 'vitest';
import { generateKeyPairSync, createSign } from 'node:crypto';
import { DEFAULT_PROJECT_ID, resetJwksCache, buildDmContent, isChatStaffDoc, processDmRequest } from './dm.js';

const FAKE_TOKEN = 'MTIzNDU2.abcdEF.ghijKLmnop-qrst_uvw';
const PROJECT = DEFAULT_PROJECT_ID;
const NOW = Date.UTC(2026, 11, 20, 12, 0, 0);
const nowSec = Math.floor(NOW / 1000);
const b64url = (input) => Buffer.from(input).toString('base64url');

const key = (() => {
    const { publicKey, privateKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
    return { kid: 'k1', privateKey, jwk: { ...publicKey.export({ format: 'jwk' }), kid: 'k1', alg: 'RS256', use: 'sig' } };
})();

const signToken = (claims = {}) => {
    const h = b64url(JSON.stringify({ alg: 'RS256', typ: 'JWT', kid: key.kid }));
    const p = b64url(JSON.stringify({
        aud: PROJECT, iss: `https://securetoken.google.com/${PROJECT}`,
        sub: 'maria', email: 'maria@empresa.com', iat: nowSec - 60, exp: nowSec + 3600, ...claims
    }));
    const sig = createSign('RSA-SHA256').update(`${h}.${p}`).sign(key.privateKey).toString('base64url');
    return `${h}.${p}.${sig}`;
};

const fsDoc = (fields, name = '') => ({
    ...(name ? { name } : {}),
    fields: Object.fromEntries(Object.entries(fields).map(([k, v]) => [
        k, typeof v === 'boolean' ? { booleanValue: v } : { stringValue: String(v) }
    ]))
});
const json = (status, body) => ({ ok: status >= 200 && status < 300, status, json: async () => body });

const colabs = {
    maria: { name: 'Maria', role: 'Operacional' },
    gestor1: { name: 'Gestor Um', role: 'Gestor', discordUserId: '123456789012345678' },
    sup1: { name: 'Sup Um', accessLevel: 'supervisor', discordUserId: '223456789012345678' },
    sup2: { name: 'Sup Inativo', accessLevel: 'supervisor', active: false, discordUserId: '323456789012345678' },
    colega: { name: 'Colega', role: 'Operacional', discordUserId: '423456789012345678' }
};

const makeFetch = ({ message }) => {
    const calls = { discord: [] };
    const fetchImpl = async (url, options = {}) => {
        if (url.includes('securetoken@system.gserviceaccount.com')) return json(200, { keys: [key.jwk] });
        if (url.includes('firestore.googleapis.com')) {
            const path = url.split('/documents/')[1];
            if (path.startsWith('collaborators?')) {
                return json(200, { documents: Object.entries(colabs).map(([id, f]) => fsDoc(f, `projects/${PROJECT}/databases/(default)/documents/collaborators/${id}`)) });
            }
            if (path.startsWith('schedule_5x2_chat/')) return message ? json(200, fsDoc(message)) : json(404, {});
            if (path.startsWith('collaborators/')) {
                const id = path.split('/')[1];
                return colabs[id] ? json(200, fsDoc(colabs[id])) : json(404, {});
            }
            return json(404, {});
        }
        if (url.includes('discord.com/api')) {
            const body = JSON.parse(options.body);
            calls.discord.push({ url, body });
            if (url.endsWith('/users/@me/channels')) return json(200, { id: `chan-${body.recipient_id}` });
            return json(200, { id: 'msg' });
        }
        throw new Error(`URL inesperada: ${url}`);
    };
    return { fetchImpl, calls };
};

const run = (message, { uid = 'maria', body = { event: 'schedule_chat', messageId: 'm1' } } = {}) => {
    const { fetchImpl, calls } = makeFetch({ message });
    return processDmRequest({
        body, idToken: signToken({ sub: uid }), env: { DISCORD_BOT_TOKEN: FAKE_TOKEN }, fetchImpl, now: NOW
    }).then((res) => ({ ...res, calls }));
};

const fresh = (extra = {}) => ({
    authorId: 'maria', authorName: 'Maria', content: 'Posso trocar minha folga de domingo?', isStaff: false,
    createdAt: new Date(NOW - 60 * 1000).toISOString(), ...extra
});

beforeEach(() => resetJwksCache());

describe('DM do chat de dúvidas da Escala 5x2', () => {
    it('avisa gestores e supervisores ativos com o texto lido do banco', async () => {
        const { status, json: body, calls } = await run(fresh());
        expect(status).toBe(200);
        expect(body.summary.sent).toBe(2);
        const opened = calls.discord.filter(c => c.url.endsWith('/users/@me/channels')).map(c => c.body.recipient_id).sort();
        expect(opened).toEqual(['123456789012345678', '223456789012345678']);
        const text = calls.discord.find(c => c.url.endsWith('/messages')).body.content;
        expect(text).toContain('Maria perguntou');
        expect(text).toContain('> Posso trocar minha folga de domingo?');
        expect(text).toContain('tab=my_dashboard');
    });

    it('só o autor da mensagem pode pedir o aviso', async () => {
        const { status } = await run(fresh({ authorId: 'outra-pessoa' }));
        expect(status).toBe(403);
    });

    it('mensagem antiga, da gestão ou inexistente não envia nada', async () => {
        const old = await run(fresh({ createdAt: new Date(NOW - 60 * 60 * 1000).toISOString() }));
        expect(old.json.summary.sent).toBe(0);
        expect(old.calls.discord).toHaveLength(0);

        const staff = await run(fresh({ isStaff: true }));
        expect(staff.calls.discord).toHaveLength(0);

        expect((await run(null)).status).toBe(404);
        expect((await run(fresh(), { body: { event: 'schedule_chat', messageId: '../x' } })).status).toBe(400);
    });
});

describe('texto e filtro do aviso', () => {
    it('limpa marcações do Discord no nome e cita o texto', () => {
        const text = buildDmContent('schedule_chat', { author: '@everyone *Maria*', content: 'olá\n`code`' }, 'https://hub.example/home');
        expect(text).toContain('everyone Maria perguntou');
        expect(text).toContain('> olá');
        expect(text).not.toContain('`');
    });

    it('isChatStaffDoc reconhece gestor e supervisor (nível tem prioridade sobre o cargo, que só vale por igualdade)', () => {
        expect(isChatStaffDoc(fsDoc({ role: 'Gestor' }))).toBe(true);
        expect(isChatStaffDoc(fsDoc({ role: 'Supervisor' }))).toBe(true);
        expect(isChatStaffDoc(fsDoc({ role: 'Supervisor de Suporte' }))).toBe(false);
        expect(isChatStaffDoc(fsDoc({ accessLevel: 'apoio', role: 'Gestor' }))).toBe(false);
        expect(isChatStaffDoc(fsDoc({ role: 'Operacional' }))).toBe(false);
    });
});
