/**
 * Anexos dos chamados no Supabase Storage (bucket público "painel-anexos").
 *
 * O login continua no Firebase, então o navegador NUNCA recebe a chave do Supabase. Fluxo:
 *  1. o navegador pede a /api/attachment um endereço de envio assinado (com o login Firebase);
 *  2. esta rota confere o login, o caminho (só a pasta de quem enviou), o tipo e o tamanho;
 *  3. o navegador envia o arquivo direto ao Supabase usando o endereço assinado (vale para 1 arquivo);
 *  4. apagar também passa por aqui, só dentro da pasta de quem pede.
 *
 * Esta pasta começa com "_" para a Vercel NÃO expor estes arquivos como rotas.
 */

export const ATTACHMENT_BUCKET = 'painel-anexos';
export const MAX_ATTACHMENT_BYTES = 10 * 1024 * 1024;
export const ATTACHMENT_TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/gif', 'application/pdf'];
export const ATTACHMENT_PER_MINUTE = 40;

export const AVATAR_TYPES = ['image/png', 'image/jpeg', 'image/webp'];
export const MAX_AVATAR_BYTES = 1024 * 1024;

// report-attachments/{uid}/{arquivo} (anexos) ou avatars/{uid}/{arquivo} (foto de perfil), sem "..", sem barras extras
const PATH_RE = /^(report-attachments|avatars)\/([A-Za-z0-9]{1,128})\/([A-Za-z0-9._-]{1,140})$/;

/** @returns {{ ok: true, uid: string, folder: string } | { ok: false }} */
export const parseAttachmentPath = (path) => {
    const match = PATH_RE.exec(String(path || ''));
    if (!match || String(path).includes('..')) return { ok: false };
    return { ok: true, uid: match[2], folder: match[1] };
};

export const getSupabaseConfig = (env = {}) => {
    const url = String(env.SUPABASE_URL || env.VITE_SUPABASE_URL || '').trim().replace(/\/+$/, '');
    const key = String(env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
    if (!/^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(url) || !key) return null;
    return { url, key };
};

export const publicUrlFor = (config, path) =>
    `${config.url}/storage/v1/object/public/${ATTACHMENT_BUCKET}/${path}`;

/** Valida o pedido { action, path, type, size } contra o usuário logado. */
export const validateAttachmentRequest = (body, uid) => {
    const action = body?.action;
    if (action !== 'sign' && action !== 'delete') {
        return { ok: false, status: 400, message: 'Ação inválida.' };
    }
    const parsed = parseAttachmentPath(body?.path);
    if (!parsed.ok) return { ok: false, status: 400, message: 'Caminho do anexo inválido.' };
    if (parsed.uid !== uid) return { ok: false, status: 403, message: 'Você só pode mexer nos seus próprios anexos.' };

    if (action === 'sign') {
        const type = String(body?.type || '').toLowerCase();
        if (!ATTACHMENT_TYPES.includes(type)) {
            return { ok: false, status: 415, message: 'Use imagem (PNG, JPG, WebP, GIF) ou PDF.' };
        }
        const size = Number(body?.size);
        if (parsed.folder === 'avatars') {
            if (!AVATAR_TYPES.includes(type)) {
                return { ok: false, status: 415, message: 'A foto de perfil deve ser PNG, JPG ou WebP.' };
            }
            if (!Number.isFinite(size) || size <= 0 || size > MAX_AVATAR_BYTES) {
                return { ok: false, status: 413, message: 'A foto de perfil passa de 1 MB.' };
            }
        }
        if (!Number.isFinite(size) || size <= 0 || size > MAX_ATTACHMENT_BYTES) {
            return { ok: false, status: 413, message: 'O arquivo passa de 10 MB.' };
        }
    }
    return { ok: true, action, path: String(body.path) };
};

/** Pede ao Supabase um endereço de envio de uso único para o caminho. */
export const createSignedUpload = async (config, path, fetchImpl = fetch) => {
    const response = await fetchImpl(`${config.url}/storage/v1/object/upload/sign/${ATTACHMENT_BUCKET}/${path}`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${config.key}`, apikey: config.key, 'Content-Type': 'application/json' },
        body: '{}'
    });
    const data = await response.json().catch(() => null);
    if (!response.ok || !data) {
        throw new Error(`Supabase recusou o envio (HTTP ${response.status}).`);
    }
    const token = data.token || (typeof data.url === 'string' ? new URL(data.url, config.url).searchParams.get('token') : '');
    if (!token) throw new Error('Supabase não devolveu o token de envio.');
    return {
        uploadUrl: `${config.url}/storage/v1/object/upload/sign/${ATTACHMENT_BUCKET}/${path}?token=${encodeURIComponent(token)}`,
        publicUrl: publicUrlFor(config, path)
    };
};

/** Apaga o arquivo. Arquivo que já não existe conta como apagado. */
export const removeObject = async (config, path, fetchImpl = fetch) => {
    const response = await fetchImpl(`${config.url}/storage/v1/object/${ATTACHMENT_BUCKET}/${path}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${config.key}`, apikey: config.key }
    });
    if (!response.ok && response.status !== 404 && response.status !== 400) {
        throw new Error(`Supabase recusou apagar (HTTP ${response.status}).`);
    }
    return true;
};
