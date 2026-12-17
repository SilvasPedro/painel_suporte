import { describe, it, expect, beforeEach } from 'vitest';
import { generateKeyPairSync, createSign, randomBytes } from 'node:crypto';
import { DEFAULT_PROJECT_ID, resetJwksCache } from './dm.js';
import { resetRateLimit } from './aiGuard.js';
import { parseKey, encryptSecret, decryptSecret, processEasyAuthRequest } from './easyAuth.js';

const NOW = Date.UTC(2026, 11, 17, 12, 0, 0);
const nowSec = Math.floor(NOW / 1000);
const KEY_HEX = randomBytes(32).toString('hex');
const env = { EASYAUTH_ENC_KEY: KEY_HEX };

const makeKey = (kid) => {
    const { publicKey, privateKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
    return { kid, privateKey, jwk: { ...publicKey.export({ format: 'jwk' }), kid, alg: 'RS256', use: 'sig' } };
};
const b64url = (input) => Buffer.from(input).toString('base64url');
const signToken = (key, claims = {}) => {
    const h = b64url(JSON.stringify({ alg: 'RS256', typ: 'JWT', kid: key.kid }));
    const p = b64url(JSON.stringify({
        aud: DEFAULT_PROJECT_ID, iss: `https://securetoken.google.com/${DEFAULT_PROJECT_ID}`,
        sub: 'u1', email: 'u1@empresa.com', iat: nowSec - 60, exp: nowSec + 3600, ...claims
    }));
    return `${h}.${p}.${createSign('RSA-SHA256').update(`${h}.${p}`).sign(key.privateKey).toString('base64url')}`;
};
const json = (status, body) => ({ ok: status >= 200 && status < 300, status, json: async () => body });
const makeFetch = (key, docs = {}) => async (url) => {
    if (url.includes('securetoken@system.gserviceaccount.com')) return json(200, { keys: [key.jwk] });
    if (url.includes('firestore.googleapis.com')) {
        const path = url.split('/documents/')[1];
        return docs[path]
            ? json(200, { fields: Object.fromEntries(Object.entries(docs[path]).map(([k, v]) => [k, typeof v === 'boolean' ? { booleanValue: v } : { stringValue: String(v) }])) })
            : json(404, {});
    }
    throw new Error(`URL inesperada: ${url}`);
};

// Banco falso mínimo (mesma superfície que o handler usa do firebase-admin)
const makeDb = (initial = null) => {
    const store = { doc: initial, logs: [] };
    return {
        store,
        collection: (name) => ({
            doc: () => ({
                get: async () => ({ exists: Boolean(store.doc), data: () => store.doc }),
                set: async (value) => { store.doc = value; }
            }),
            add: async (value) => { store.logs.push({ collection: name, ...value }); }
        })
    };
};

let key;
beforeEach(() => { key = key || makeKey('k1'); resetJwksCache(); resetRateLimit(); });

const call = (over = {}) => processEasyAuthRequest({
    method: 'GET', req: { headers: { authorization: `Bearer ${signToken(key)}` } }, env, now: NOW,
    fetchImpl: makeFetch(key, { 'collaborators/u1': { name: 'Ana', accessLevel: 'apoio' } }),
    db: makeDb(), ...over
});

describe('cifra', () => {
    it('cifra e decifra ida e volta; texto cifrado não contém a senha; adulteração falha', () => {
        const k = parseKey(KEY_HEX);
        const box = encryptSecret('S3nh@ secreta', k);
        expect(JSON.stringify(box)).not.toContain('S3nh@');
        expect(decryptSecret(box, k)).toBe('S3nh@ secreta');
        expect(() => decryptSecret({ ...box, data: encryptSecret('outra', k).data }, k)).toThrow();
        expect(() => decryptSecret(box, parseKey(randomBytes(32).toString('hex')))).toThrow();
        expect(encryptSecret('a', k).iv).not.toBe(encryptSecret('a', k).iv);
    });
    it('aceita chave em hex ou base64 de 32 bytes e recusa o resto', () => {
        expect(parseKey(KEY_HEX)).toHaveLength(32);
        expect(parseKey(randomBytes(32).toString('base64'))).toHaveLength(32);
        expect(parseKey('')).toBeNull();
        expect(parseKey('curta')).toBeNull();
    });
});

describe('/api/easyauth', () => {
    it('sem login responde 401', async () => {
        const r = await call({ req: { headers: {} } });
        expect(r.status).toBe(401);
    });
    it('operacional, inativo e sem cadastro respondem 403', async () => {
        for (const doc of [{ accessLevel: 'colaborador' }, { accessLevel: 'apoio', active: false }, { accessLevel: 'apoio', status: 'Inativo' }, null]) {
            const r = await call({ fetchImpl: makeFetch(key, doc ? { 'collaborators/u1': doc } : {}) });
            expect(r.status).toBe(403);
        }
    });
    it('cargo "Gestor" com accessLevel colaborador é recusado (nível manda)', async () => {
        const r = await call({ fetchImpl: makeFetch(key, { 'collaborators/u1': { role: 'Gestor', accessLevel: 'colaborador' } }) });
        expect(r.status).toBe(403);
    });
    it('sem chave de cifra ou sem banco responde 503', async () => {
        expect((await call({ env: {} })).status).toBe(503);
        expect((await call({ db: null })).status).toBe(503);
    });

    it('GET devolve só o e-mail, nunca a senha', async () => {
        const k = parseKey(KEY_HEX);
        const db = makeDb({ email: 'equipe@x.com', password: encryptSecret('segredo', k) });
        const r = await call({ db });
        expect(r.status).toBe(200);
        expect(r.json).toMatchObject({ configured: true, email: 'equipe@x.com' });
        expect(JSON.stringify(r.json)).not.toContain('segredo');
        expect((await call({ db: makeDb() })).json.configured).toBe(false);
    });

    it('apoio e qualidade copiam a senha e a cópia é registrada', async () => {
        const k = parseKey(KEY_HEX);
        for (const level of ['apoio', 'qualidade']) {
            resetRateLimit();
            const db = makeDb({ email: 'e@x.com', password: encryptSecret('segredo', k) });
            const r = await call({ method: 'POST', body: { action: 'reveal' }, db, fetchImpl: makeFetch(key, { 'collaborators/u1': { name: 'Ana', accessLevel: level } }) });
            expect(r).toMatchObject({ status: 200, json: { password: 'segredo' } });
            expect(db.store.logs).toEqual([expect.objectContaining({ collection: 'easyauth_log', action: 'copiou-senha', uid: 'u1', name: 'Ana' })]);
        }
    });
    it('reveal sem senha cadastrada responde 404 e limita cópias por minuto', async () => {
        expect((await call({ method: 'POST', body: { action: 'reveal' } })).status).toBe(404);
        const k = parseKey(KEY_HEX);
        const db = makeDb({ email: 'e@x.com', password: encryptSecret('s', k) });
        let last;
        for (let i = 0; i < 11; i += 1) last = await call({ method: 'POST', body: { action: 'reveal' }, db });
        expect(last.status).toBe(429);
        expect(last.headers['Retry-After']).toBeTruthy();
    });
    it('reveal com documento adulterado responde 500 sem vazar nada', async () => {
        const k = parseKey(KEY_HEX);
        const box = encryptSecret('s', k);
        const r = await call({ method: 'POST', body: { action: 'reveal' }, db: makeDb({ email: 'e@x.com', password: { ...box, tag: encryptSecret('x', k).tag } }) });
        expect(r.status).toBe(500);
    });

    it('só a gestão salva; salva cifrado e registra', async () => {
        const staffDocs = { 'collaborators/u1': { name: 'Gil', accessLevel: 'supervisor' } };
        const denied = await call({ method: 'POST', body: { action: 'save', email: 'a@b.com', password: 'x' } }); // apoio
        expect(denied.status).toBe(403);
        const db = makeDb();
        const r = await call({ method: 'POST', body: { action: 'save', email: ' a@b.com ', password: 'Nova#123' }, db, fetchImpl: makeFetch(key, staffDocs) });
        expect(r).toMatchObject({ status: 200, json: { ok: true, email: 'a@b.com' } });
        expect(JSON.stringify(db.store.doc)).not.toContain('Nova#123');
        expect(decryptSecret(db.store.doc.password, parseKey(KEY_HEX))).toBe('Nova#123');
        expect(db.store.doc.updatedBy).toBe('u1');
        expect(db.store.logs[0]).toMatchObject({ action: 'alterou-credenciais', uid: 'u1' });
    });
    it('save valida os campos', async () => {
        const staffDocs = { 'collaborators/u1': { accessLevel: 'gestor' } };
        for (const body of [{ action: 'save', email: '', password: 'x' }, { action: 'save', email: 'a@b.com', password: '' }, { action: 'save', email: 'a@b.com' }]) {
            expect((await call({ method: 'POST', body, fetchImpl: makeFetch(key, staffDocs) })).status).toBe(400);
        }
        expect((await call({ method: 'POST', body: { action: 'save', email: 'a@b.com', password: 'x'.repeat(201) }, fetchImpl: makeFetch(key, staffDocs) })).status).toBe(413);
        expect((await call({ method: 'POST', body: { action: 'nada' } })).status).toBe(400);
        expect((await call({ method: 'DELETE' })).status).toBe(405);
    });
});
