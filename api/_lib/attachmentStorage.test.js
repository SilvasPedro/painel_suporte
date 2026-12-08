import { describe, it, expect, vi } from 'vitest';
import {
    parseAttachmentPath, getSupabaseConfig, validateAttachmentRequest, createSignedUpload, removeObject, publicUrlFor,
    MAX_ATTACHMENT_BYTES, MAX_AVATAR_BYTES
} from './attachmentStorage.js';

const config = { url: 'https://abc123.supabase.co', key: 'service-key' };
const okPath = 'report-attachments/uid1/1700000000000-abc123-foto.webp';

describe('parseAttachmentPath', () => {
    it('aceita só report-attachments/{uid}/{arquivo}', () => {
        expect(parseAttachmentPath(okPath)).toEqual({ ok: true, uid: 'uid1', folder: 'report-attachments' });
        expect(parseAttachmentPath('avatars/uid1/1-abc-foto.webp')).toEqual({ ok: true, uid: 'uid1', folder: 'avatars' });
        expect(parseAttachmentPath('report-attachments/uid1/../uid2/a.png').ok).toBe(false);
        expect(parseAttachmentPath('report-attachments/uid1/sub/a.png').ok).toBe(false);
        expect(parseAttachmentPath('outra-pasta/uid1/a.png').ok).toBe(false);
        expect(parseAttachmentPath('').ok).toBe(false);
        expect(parseAttachmentPath(undefined).ok).toBe(false);
    });
});

describe('getSupabaseConfig', () => {
    it('exige URL do Supabase em https e a chave de serviço', () => {
        expect(getSupabaseConfig({ SUPABASE_URL: 'https://abc123.supabase.co/', SUPABASE_SERVICE_ROLE_KEY: 'k' }))
            .toEqual({ url: 'https://abc123.supabase.co', key: 'k' });
        expect(getSupabaseConfig({ SUPABASE_URL: 'https://abc123.supabase.co' })).toBeNull();
        expect(getSupabaseConfig({ SUPABASE_URL: 'http://abc123.supabase.co', SUPABASE_SERVICE_ROLE_KEY: 'k' })).toBeNull();
        expect(getSupabaseConfig({ SUPABASE_URL: 'https://evil.com', SUPABASE_SERVICE_ROLE_KEY: 'k' })).toBeNull();
        expect(getSupabaseConfig({})).toBeNull();
    });
});

describe('validateAttachmentRequest', () => {
    const sign = (extra = {}) => ({ action: 'sign', path: okPath, type: 'image/webp', size: 1000, ...extra });

    it('libera o envio na própria pasta', () => {
        expect(validateAttachmentRequest(sign(), 'uid1')).toEqual({ ok: true, action: 'sign', path: okPath });
        expect(validateAttachmentRequest({ action: 'delete', path: okPath }, 'uid1').ok).toBe(true);
    });
    it('recusa pasta de outra pessoa, ação e caminho inválidos', () => {
        expect(validateAttachmentRequest(sign(), 'uid2').status).toBe(403);
        expect(validateAttachmentRequest({ action: 'delete', path: okPath }, 'uid2').status).toBe(403);
        expect(validateAttachmentRequest({ action: 'list', path: okPath }, 'uid1').status).toBe(400);
        expect(validateAttachmentRequest(sign({ path: 'x/y' }), 'uid1').status).toBe(400);
        expect(validateAttachmentRequest(null, 'uid1').status).toBe(400);
    });
    it('recusa tipo e tamanho fora do permitido', () => {
        expect(validateAttachmentRequest(sign({ type: 'image/svg+xml' }), 'uid1').status).toBe(415);
        expect(validateAttachmentRequest(sign({ type: 'application/x-msdownload' }), 'uid1').status).toBe(415);
        expect(validateAttachmentRequest(sign({ size: MAX_ATTACHMENT_BYTES + 1 }), 'uid1').status).toBe(413);
        expect(validateAttachmentRequest(sign({ size: 0 }), 'uid1').status).toBe(413);
        expect(validateAttachmentRequest(sign({ size: 'abc' }), 'uid1').status).toBe(413);
    });
});

describe('validateAttachmentRequest (avatars)', () => {
    const path = 'avatars/uid1/1700000000000-abc123-foto.webp';
    const sign = (extra = {}) => ({ action: 'sign', path, type: 'image/webp', size: 50000, ...extra });

    it('libera foto de perfil pequena na própria pasta e recusa a de outra pessoa', () => {
        expect(validateAttachmentRequest(sign(), 'uid1').ok).toBe(true);
        expect(validateAttachmentRequest({ action: 'delete', path }, 'uid1').ok).toBe(true);
        expect(validateAttachmentRequest(sign(), 'uid2').status).toBe(403);
    });
    it('recusa PDF, GIF e arquivo acima de 1 MB como foto de perfil', () => {
        expect(validateAttachmentRequest(sign({ type: 'application/pdf' }), 'uid1').status).toBe(415);
        expect(validateAttachmentRequest(sign({ type: 'image/gif' }), 'uid1').status).toBe(415);
        expect(validateAttachmentRequest(sign({ size: MAX_AVATAR_BYTES + 1 }), 'uid1').status).toBe(413);
    });
});

describe('createSignedUpload', () => {
    it('monta o endereço de envio e o endereço público', async () => {
        const fetchImpl = vi.fn().mockResolvedValue({ ok: true, status: 200, json: async () => ({ url: `/object/upload/sign/painel-anexos/${okPath}?token=eyJ.abc_d-e.sig` }) });
        const result = await createSignedUpload(config, okPath, fetchImpl);
        expect(fetchImpl.mock.calls[0][0]).toBe(`https://abc123.supabase.co/storage/v1/object/upload/sign/painel-anexos/${okPath}`);
        expect(fetchImpl.mock.calls[0][1].headers.Authorization).toBe('Bearer service-key');
        expect(result.uploadUrl).toContain('?token=eyJ.abc_d-e.sig');
        expect(result.publicUrl).toBe(publicUrlFor(config, okPath));
    });
    it('falha quando o Supabase recusa ou não manda token', async () => {
        await expect(createSignedUpload(config, okPath, vi.fn().mockResolvedValue({ ok: false, status: 500, json: async () => null }))).rejects.toThrow(/500/);
        await expect(createSignedUpload(config, okPath, vi.fn().mockResolvedValue({ ok: true, status: 200, json: async () => ({}) }))).rejects.toThrow(/token/);
    });
});

describe('removeObject', () => {
    it('trata arquivo já apagado como sucesso e falha em erro de servidor', async () => {
        expect(await removeObject(config, okPath, vi.fn().mockResolvedValue({ ok: false, status: 404 }))).toBe(true);
        expect(await removeObject(config, okPath, vi.fn().mockResolvedValue({ ok: true, status: 200 }))).toBe(true);
        await expect(removeObject(config, okPath, vi.fn().mockResolvedValue({ ok: false, status: 500 }))).rejects.toThrow(/500/);
    });
});
