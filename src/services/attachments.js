/**
 * Anexos dos chamados no Supabase Storage (bucket "painel-anexos").
 *
 * Caminho: report-attachments/{uid}/{data}-{código}-{nome}. O Firestore guarda só os dados do arquivo
 * (campo `attachments` do chamado); o arquivo em si fica no Supabase. O envio e a remoção passam pela rota
 * /api/attachment, que confere o login Firebase (a chave do Supabase fica só no servidor).
 */

import { getAuthHeaders } from './apiAuth';
import { compressImage, isCompressibleImage } from '../utils/imageCompress';

export const ATTACHMENT_LIMITS = {
    maxFiles: 6,                       // por chamado
    maxBytes: 10 * 1024 * 1024,        // por arquivo, depois da compactação (igual ao limite do bucket e da rota /api/attachment)
    maxPickBytes: 25 * 1024 * 1024     // tamanho aceito na escolha, antes de compactar
};

const ALLOWED_TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/gif', 'application/pdf'];

const SAFE_URL = /^https:\/\/[a-z0-9-]+\.supabase\.co\/storage\/v1\/object\/public\/painel-anexos\//i;

/** Só mostra arquivos que vêm do nosso Storage (o campo vem do banco e não deve apontar para qualquer site). */
export const isSafeAttachmentUrl = (url) => SAFE_URL.test(String(url || ''));

export const isImageAttachment = (attachment) => String(attachment?.type || '').startsWith('image/');

/** Mantém letras, números, ponto, hífen e sublinhado; o resto vira "-". */
export const sanitizeFileName = (name) => {
    const clean = String(name || 'arquivo')
        .normalize('NFD').replace(/[̀-ͯ]/g, '')
        .replace(/[^a-zA-Z0-9._-]+/g, '-')
        .replace(/-{2,}/g, '-')
        .replace(/^[-.]+|[-.]+$/g, '');
    return (clean || 'arquivo').slice(-80);
};

export const buildStoragePath = (uid, fileName, now = Date.now(), code = Math.random().toString(36).slice(2, 8), folder = 'report-attachments') =>
    `${folder}/${uid}/${now}-${code}-${sanitizeFileName(fileName)}`;

/** Caminho no Storage de uma foto de perfil (avatars/{uid}/{arquivo}) a partir do endereço público; '' se não for nossa. */
export const avatarPathFromUrl = (url) => {
    const match = /^https:\/\/[a-z0-9-]+\.supabase\.co\/storage\/v1\/object\/public\/painel-anexos\/(avatars\/[A-Za-z0-9]{1,128}\/[A-Za-z0-9._-]{1,140})$/i.exec(String(url || '').trim());
    return match ? match[1] : '';
};

/** Chama /api/attachment com o login do usuário. Devolve o JSON ou lança Error com mensagem pronta. */
const callAttachmentApi = async (payload) => {
    const headers = await getAuthHeaders().catch(() => {
        throw new Error('Entre no sistema para anexar arquivos.');
    });
    let response;
    try {
        response = await fetch('/api/attachment', { method: 'POST', headers, body: JSON.stringify(payload) });
    } catch {
        throw Object.assign(new Error('A conexão caiu durante o envio. Tente de novo.'), { code: 'storage/network-request-failed' });
    }
    const data = await response.json().catch(() => null);
    if (!response.ok) {
        const code = response.status === 401 || response.status === 403 ? 'storage/unauthorized' : '';
        throw Object.assign(new Error(data?.message || `O servidor recusou o anexo (HTTP ${response.status}).`), { code });
    }
    return data || {};
};

/** Envia o arquivo ao endereço assinado do Supabase, informando o andamento (0 a 100). */
const putToSignedUrl = (uploadUrl, body, type, onProgress) => new Promise((resolve, reject) => {
    const form = new FormData();
    form.append('cacheControl', '31536000');
    form.append('', new Blob([body], { type }));
    const xhr = new XMLHttpRequest();
    xhr.open('PUT', uploadUrl);
    xhr.upload.onprogress = (event) => {
        if (event.lengthComputable && event.total) onProgress(Math.round((event.loaded / event.total) * 100));
    };
    xhr.onload = () => {
        if (xhr.status >= 200 && xhr.status < 300) return resolve();
        reject(new Error(`O armazenamento recusou o arquivo (HTTP ${xhr.status}).`));
    };
    xhr.onerror = () => reject(Object.assign(new Error('A conexão caiu durante o envio. Tente de novo.'), { code: 'storage/network-request-failed' }));
    xhr.onabort = () => reject(Object.assign(new Error('Envio cancelado.'), { code: 'storage/canceled' }));
    xhr.send(form);
});

/** @returns {{ ok: true } | { ok: false, error: string }} */
export const validatePickedFile = (file, currentCount = 0) => {
    if (!file) return { ok: false, error: 'Arquivo inválido.' };
    if (currentCount >= ATTACHMENT_LIMITS.maxFiles) {
        return { ok: false, error: `Limite de ${ATTACHMENT_LIMITS.maxFiles} anexos por chamado.` };
    }
    if (!ALLOWED_TYPES.includes(String(file.type || '').toLowerCase())) {
        return { ok: false, error: `"${file.name}": use imagem (PNG, JPG, WebP, GIF) ou PDF.` };
    }
    if (file.size > ATTACHMENT_LIMITS.maxPickBytes) {
        return { ok: false, error: `"${file.name}" passa de 25 MB.` };
    }
    return { ok: true };
};

/**
 * Compacta (quando for imagem) e envia para o Storage.
 * @param {File} file
 * @param {{ uid: string, uploaderName?: string, onProgress?: (percent: number) => void }} options
 * @returns {Promise<object>} dados do anexo, prontos para gravar no chamado
 */
export const uploadAttachment = async (file, { uid, uploaderName = '', onProgress = () => {} }) => {
    if (!uid) throw new Error('Entre no sistema para anexar arquivos.');

    let body = file;
    let name = file.name;
    let type = file.type;
    let width = 0;
    let height = 0;
    if (isCompressibleImage(file)) {
        const result = await compressImage(file);
        body = result.blob;
        name = result.name;
        type = result.type;
        width = result.width;
        height = result.height;
    }
    if (body.size > ATTACHMENT_LIMITS.maxBytes) {
        throw new Error(`"${file.name}" continua acima de 10 MB. Reduza o arquivo e tente de novo.`);
    }

    const path = buildStoragePath(uid, name);
    const { uploadUrl, publicUrl: url } = await callAttachmentApi({ action: 'sign', path, type, size: body.size });
    await putToSignedUrl(uploadUrl, body, type, onProgress);

    return {
        id: path.split('/').pop(),
        path,
        url,
        name,
        type,
        size: body.size,
        originalSize: file.size,
        width,
        height,
        uploadedAt: new Date().toISOString(),
        uploadedBy: uploaderName || uid
    };
};

/** Remove o arquivo do Storage. Falha em silêncio (o arquivo pode ser de outra pessoa ou já ter sido removido). */
export const deleteAttachment = async (attachment) => {
    if (!attachment?.path) return false;
    try {
        await callAttachmentApi({ action: 'delete', path: attachment.path });
        return true;
    } catch {
        return false;
    }
};

export const AVATAR_LIMITS = { maxSide: 256, quality: 0.85, maxPickBytes: 10 * 1024 * 1024 };
const AVATAR_PICK_TYPES = ['image/png', 'image/jpeg', 'image/webp'];

/** Foto de perfil: PNG, JPG ou WebP. Devolve { ok } ou { ok: false, error }. */
export const validateAvatarFile = (file) => {
    if (!file) return { ok: false, error: 'Arquivo inválido.' };
    if (!AVATAR_PICK_TYPES.includes(String(file.type || '').toLowerCase())) return { ok: false, error: 'Use uma imagem PNG, JPG ou WebP.' };
    if (file.size > AVATAR_LIMITS.maxPickBytes) return { ok: false, error: 'A imagem passa de 10 MB.' };
    return { ok: true };
};

/**
 * Reduz a foto para no máximo 256 px e envia para avatars/{uid}/ no Storage.
 * @returns {Promise<{ url: string, path: string, size: number }>}
 */
export const uploadAvatar = async (file, { uid, onProgress = () => {} }) => {
    if (!uid) throw new Error('Entre no sistema para trocar a foto.');
    const result = await compressImage(file, { maxSide: AVATAR_LIMITS.maxSide, quality: AVATAR_LIMITS.quality });
    if (result.blob.size > 1024 * 1024) throw new Error('A foto continua acima de 1 MB. Escolha uma imagem menor.');
    const path = buildStoragePath(uid, result.name, Date.now(), undefined, 'avatars');
    const { uploadUrl, publicUrl } = await callAttachmentApi({ action: 'sign', path, type: result.type, size: result.blob.size });
    await putToSignedUrl(uploadUrl, result.blob, result.type, onProgress);
    return { url: publicUrl, path, size: result.blob.size };
};

/** Apaga uma foto de perfil guardada no nosso Storage (pelo endereço). Ignora URLs externas e falha em silêncio. */
export const deleteAvatarByUrl = async (url) => {
    const path = avatarPathFromUrl(url);
    return path ? deleteAttachment({ path }) : false;
};

/** Mensagem clara para os erros mais comuns do envio. */
export const describeUploadError = (error) => {
    const code = String(error?.code || '');
    if (code === 'storage/unauthorized') return 'Sem permissão para enviar. Entre novamente e tente de novo.';
    if (code === 'storage/quota-exceeded') return 'A cota do armazenamento acabou.';
    if (code === 'storage/network-request-failed') return 'A conexão caiu durante o envio. Tente de novo.';
    if (code === 'storage/canceled') return 'Envio cancelado.';
    return error?.message || 'Não foi possível enviar o arquivo.';
};
