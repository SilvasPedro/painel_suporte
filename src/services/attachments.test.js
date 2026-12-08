import { describe, it, expect, vi } from 'vitest';

vi.mock('./firebase', () => ({ auth: {} }));

import {
    ATTACHMENT_LIMITS, sanitizeFileName, buildStoragePath, validatePickedFile, isSafeAttachmentUrl, isImageAttachment, describeUploadError,
    avatarPathFromUrl, validateAvatarFile
} from './attachments';

describe('nomes e caminhos', () => {
    it('sanitizeFileName tira acento, espaço e caracteres perigosos', () => {
        expect(sanitizeFileName('Descrição final.png')).toBe('Descricao-final.png');
        expect(sanitizeFileName('../../etc/passwd')).toBe('etc-passwd');
        expect(sanitizeFileName('')).toBe('arquivo');
        expect(sanitizeFileName('a'.repeat(200)).length).toBe(80);
    });

    it('buildStoragePath guarda na pasta de quem enviou', () => {
        expect(buildStoragePath('uid-1', 'foto final.webp', 1700000000000, 'abc123'))
            .toBe('report-attachments/uid-1/1700000000000-abc123-foto-final.webp');
    });
});

describe('foto de perfil', () => {
    it('avatarPathFromUrl só reconhece fotos do nosso Storage', () => {
        const base = 'https://abc.supabase.co/storage/v1/object/public/painel-anexos/';
        expect(avatarPathFromUrl(`${base}avatars/uid1/1-abc-foto.webp`)).toBe('avatars/uid1/1-abc-foto.webp');
        expect(avatarPathFromUrl(`${base}report-attachments/uid1/1-abc-foto.webp`)).toBe('');
        expect(avatarPathFromUrl('https://images.unsplash.com/photo-1.jpg')).toBe('');
        expect(avatarPathFromUrl('')).toBe('');
    });
    it('validateAvatarFile aceita PNG, JPG e WebP até 10 MB', () => {
        expect(validateAvatarFile({ type: 'image/webp', size: 1000 }).ok).toBe(true);
        expect(validateAvatarFile({ type: 'image/gif', size: 1000 }).ok).toBe(false);
        expect(validateAvatarFile({ type: 'application/pdf', size: 1000 }).ok).toBe(false);
        expect(validateAvatarFile({ type: 'image/png', size: 11 * 1024 * 1024 }).ok).toBe(false);
    });
});

describe('validatePickedFile', () => {
    const file = (type, size = 1000, name = 'a.png') => ({ type, size, name });
    it('aceita imagem e PDF', () => {
        expect(validatePickedFile(file('image/png')).ok).toBe(true);
        expect(validatePickedFile(file('image/jpeg')).ok).toBe(true);
        expect(validatePickedFile(file('application/pdf')).ok).toBe(true);
    });
    it('recusa outros tipos (executável, SVG, sem tipo)', () => {
        expect(validatePickedFile(file('application/x-msdownload', 10, 'a.exe')).ok).toBe(false);
        expect(validatePickedFile(file('image/svg+xml', 10, 'a.svg')).ok).toBe(false);
        expect(validatePickedFile(file('', 10, 'a')).ok).toBe(false);
    });
    it('recusa arquivo grande demais e passou do limite de anexos', () => {
        expect(validatePickedFile(file('image/png', ATTACHMENT_LIMITS.maxPickBytes + 1)).ok).toBe(false);
        expect(validatePickedFile(file('image/png'), ATTACHMENT_LIMITS.maxFiles).ok).toBe(false);
        expect(validatePickedFile(file('image/png'), ATTACHMENT_LIMITS.maxFiles - 1).ok).toBe(true);
    });
    it('arquivo nulo é inválido', () => {
        expect(validatePickedFile(null).ok).toBe(false);
    });
});

describe('segurança do endereço', () => {
    it('só aceita endereços https do bucket de anexos do Supabase', () => {
        expect(isSafeAttachmentUrl('https://abc123.supabase.co/storage/v1/object/public/painel-anexos/report-attachments/u/a.png')).toBe(true);
        expect(isSafeAttachmentUrl('https://abc123.supabase.co/storage/v1/object/public/outro-bucket/a.png')).toBe(false);
        expect(isSafeAttachmentUrl('https://evil.example.com/pixel.png')).toBe(false);
        expect(isSafeAttachmentUrl('http://abc123.supabase.co/storage/v1/object/public/painel-anexos/a.png')).toBe(false);
        expect(isSafeAttachmentUrl('javascript:alert(1)')).toBe(false);
        expect(isSafeAttachmentUrl('https://abc123.supabase.co.evil.com/storage/v1/object/public/painel-anexos/a.png')).toBe(false);
        expect(isSafeAttachmentUrl(undefined)).toBe(false);
    });
    it('isImageAttachment', () => {
        expect(isImageAttachment({ type: 'image/webp' })).toBe(true);
        expect(isImageAttachment({ type: 'application/pdf' })).toBe(false);
        expect(isImageAttachment(null)).toBe(false);
    });
});

describe('describeUploadError', () => {
    it('explica falta de permissão e queda de conexão', () => {
        expect(describeUploadError({ code: 'storage/unauthorized' })).toMatch(/permissão/);
        expect(describeUploadError({ code: 'storage/network-request-failed' })).toMatch(/conexão/);
        expect(describeUploadError(new Error('falhou'))).toBe('falhou');
    });
});
