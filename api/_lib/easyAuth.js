/**
 * Credencial compartilhada do portal EasyAuth (Smart Pre), fora do Firestore em texto puro.
 *
 * Antes a senha ficava em smart_pre_settings/easyauth, legível pelo navegador de qualquer pessoa da equipe
 * (Apoio, Líder, Supervisor e Qualidade). Agora:
 *  - a senha é cifrada (AES-256-GCM) com uma chave que só existe na Vercel (EASYAUTH_ENC_KEY);
 *  - o documento cifrado fica em smart_pre_secrets/easyauth, FECHADO para o navegador (as regras negam tudo);
 *  - o navegador só chega a ela por /api/easyauth, depois de login válido e perfil da equipe do Smart Pre;
 *  - cada cópia/alteração da senha grava um registro em easyauth_log (quem, quando, o quê).
 *
 * Esta pasta começa com "_" para a Vercel NÃO expor estes arquivos como rotas.
 */

import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';
import {
    verifyFirebaseToken, getFirestoreDoc, toPlain, isStaffUser,
    accessLevelOfDoc, isActiveColabDoc, DEFAULT_PROJECT_ID
} from './dm.js';
import { checkRateLimit } from './aiGuard.js';

export const SECRET_COLLECTION = 'smart_pre_secrets';
export const SECRET_ID = 'easyauth';
export const LOG_COLLECTION = 'easyauth_log';

const AAD = Buffer.from('hubdesk:easyauth:v1');
const MAX_EMAIL = 200;
const MAX_PASSWORD = 200;
const REVEAL_PER_MINUTE = 10;
const SAVE_PER_MINUTE = 5;

/** Chave de 32 bytes em hexadecimal (64 caracteres) ou base64. Devolve null se ausente ou inválida. */
export const parseKey = (raw) => {
    const text = String(raw || '').trim();
    if (!text) return null;
    if (/^[0-9a-fA-F]{64}$/.test(text)) return Buffer.from(text, 'hex');
    try {
        const buf = Buffer.from(text, 'base64');
        return buf.length === 32 ? buf : null;
    } catch {
        return null;
    }
};

export const encryptSecret = (plain, key) => {
    const iv = randomBytes(12);
    const cipher = createCipheriv('aes-256-gcm', key, iv);
    cipher.setAAD(AAD);
    const data = Buffer.concat([cipher.update(String(plain), 'utf8'), cipher.final()]);
    return { v: 1, iv: iv.toString('base64'), tag: cipher.getAuthTag().toString('base64'), data: data.toString('base64') };
};

export const decryptSecret = (box, key) => {
    const decipher = createDecipheriv('aes-256-gcm', key, Buffer.from(box.iv, 'base64'));
    decipher.setAAD(AAD);
    decipher.setAuthTag(Buffer.from(box.tag, 'base64'));
    return Buffer.concat([decipher.update(Buffer.from(box.data, 'base64')), decipher.final()]).toString('utf8');
};

const bearerToken = (req) => {
    const header = String(req?.headers?.authorization || '');
    return header.startsWith('Bearer ') ? header.slice(7).trim() : '';
};

/**
 * Quem vê/copia: mesma regra do Firestore antes (isSmartPreTeam + Qualidade):
 * gestão (Supervisor/Líder/master/admin) ou Apoio ou Qualidade, sempre com cadastro ativo.
 * @returns {Promise<{ allowed: boolean, staff: boolean, name: string }>}
 */
export const resolveEasyAuthAccess = async (user, ctx) => {
    if (await isStaffUser(user, ctx).catch(() => false)) {
        const colab = await getFirestoreDoc(`collaborators/${user.uid}`, ctx).catch(() => null);
        return { allowed: true, staff: true, name: String(toPlain(colab).name || '') };
    }
    const colab = await getFirestoreDoc(`collaborators/${user.uid}`, ctx).catch(() => null);
    if (colab && isActiveColabDoc(colab) && ['apoio', 'qualidade'].includes(accessLevelOfDoc(colab))) {
        return { allowed: true, staff: false, name: String(toPlain(colab).name || '') };
    }
    return { allowed: false, staff: false, name: '' };
};

const clean = (value, max) => String(value ?? '').replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, max);

/**
 * Processa a chamada de /api/easyauth.
 *  GET                                -> { configured, email, updatedAt }   (nunca a senha)
 *  POST { action: 'reveal' }          -> { password }                        (registra no log)
 *  POST { action: 'save', email, password } -> { ok, email }                 (só gestão; registra no log)
 * @param {{ method: string, body?: any, req?: any, env?: object, db: any, fetchImpl?: Function, now?: number }} args
 */
export const processEasyAuthRequest = async ({ method, body, req, env = {}, db, fetchImpl = fetch, now = Date.now(), serverTimestamp }) => {
    const projectId = env.FIREBASE_PROJECT_ID || env.VITE_FIREBASE_PROJECT_ID || DEFAULT_PROJECT_ID;
    const idToken = bearerToken(req);

    let user;
    try {
        user = await verifyFirebaseToken(idToken, { projectId, fetchImpl, now });
    } catch {
        return { status: 401, json: { error: 'nao-autenticado', message: 'Entre no sistema para ver as credenciais.' } };
    }

    const ctx = { idToken, projectId, fetchImpl };
    const access = await resolveEasyAuthAccess(user, ctx);
    if (!access.allowed) {
        return { status: 403, json: { error: 'sem-permissao', message: 'Sem permissão para as credenciais do EasyAuth.' } };
    }

    const key = parseKey(env.EASYAUTH_ENC_KEY);
    if (!key || !db) {
        return { status: 503, json: { error: 'nao-configurado', message: 'O cofre do EasyAuth ainda não foi configurado no servidor (EASYAUTH_ENC_KEY e FIREBASE_SERVICE_ACCOUNT na Vercel).' } };
    }

    const ref = db.collection(SECRET_COLLECTION).doc(SECRET_ID);
    const logAction = (action) => db.collection(LOG_COLLECTION).add({
        action, uid: user.uid, email: user.email || '', name: access.name, at: serverTimestamp ? serverTimestamp() : new Date(now)
    });

    if (method === 'GET') {
        const snap = await ref.get();
        const data = snap.exists ? snap.data() : null;
        const configured = Boolean(data?.email && data?.password?.data);
        return { status: 200, json: { configured, email: configured ? data.email : '', updatedAt: configured && data.updatedAt?.toMillis ? data.updatedAt.toMillis() : null } };
    }

    if (method !== 'POST') return { status: 405, json: { error: 'Método não permitido.' } };

    const action = body?.action;

    if (action === 'reveal') {
        const limit = checkRateLimit(`easyauth-reveal:${user.uid}`, now, REVEAL_PER_MINUTE);
        if (!limit.allowed) return { status: 429, headers: { 'Retry-After': String(limit.retryAfter) }, json: { error: 'muitas-chamadas', message: `Muitas cópias seguidas. Tente de novo em ${limit.retryAfter}s.` } };
        const snap = await ref.get();
        const data = snap.exists ? snap.data() : null;
        if (!data?.password?.data) return { status: 404, json: { error: 'nao-cadastrada', message: 'A senha ainda não foi cadastrada.' } };
        let password;
        try {
            password = decryptSecret(data.password, key);
        } catch {
            return { status: 500, json: { error: 'falha-ao-decifrar', message: 'Não foi possível ler a senha guardada. Cadastre-a de novo.' } };
        }
        await logAction('copiou-senha');
        return { status: 200, json: { password } };
    }

    if (action === 'save') {
        if (!access.staff) return { status: 403, json: { error: 'sem-permissao', message: 'Apenas a gestão pode alterar as credenciais.' } };
        const limit = checkRateLimit(`easyauth-save:${user.uid}`, now, SAVE_PER_MINUTE);
        if (!limit.allowed) return { status: 429, headers: { 'Retry-After': String(limit.retryAfter) }, json: { error: 'muitas-chamadas', message: 'Muitas alterações seguidas. Aguarde um instante.' } };
        const email = clean(body?.email, MAX_EMAIL);
        const password = typeof body?.password === 'string' ? body.password : '';
        if (!email || !password) return { status: 400, json: { error: 'pedido-invalido', message: 'Informe o e-mail e a senha.' } };
        if (password.length > MAX_PASSWORD) return { status: 413, json: { error: 'pedido-invalido', message: 'A senha é grande demais.' } };
        await ref.set({
            email,
            password: encryptSecret(password, key),
            updatedAt: serverTimestamp ? serverTimestamp() : new Date(now),
            updatedBy: user.uid
        });
        await logAction('alterou-credenciais');
        return { status: 200, json: { ok: true, email } };
    }

    return { status: 400, json: { error: 'pedido-invalido', message: 'Ação desconhecida.' } };
};
