import { describe, it, expect } from 'vitest';
import { fitWithin, renameWithExtension, formatBytes, isCompressibleImage, MAX_IMAGE_SIDE } from './imageCompress';

describe('fitWithin', () => {
    it('reduz mantendo a proporção quando passa do limite', () => {
        expect(fitWithin(3200, 1600)).toEqual({ width: 1600, height: 800 });
        expect(fitWithin(1000, 4000, 1600)).toEqual({ width: 400, height: 1600 });
    });
    it('nunca amplia', () => {
        expect(fitWithin(800, 600)).toEqual({ width: 800, height: 600 });
        expect(fitWithin(MAX_IMAGE_SIDE, 10)).toEqual({ width: MAX_IMAGE_SIDE, height: 10 });
    });
    it('não zera uma dimensão muito fina', () => {
        expect(fitWithin(20000, 3)).toEqual({ width: 1600, height: 1 });
    });
    it('medidas inválidas devolvem zero', () => {
        expect(fitWithin(0, 100)).toEqual({ width: 0, height: 0 });
        expect(fitWithin(undefined, undefined)).toEqual({ width: 0, height: 0 });
    });
});

describe('nomes e tamanhos', () => {
    it('renameWithExtension troca só a extensão', () => {
        expect(renameWithExtension('print tela.png', 'webp')).toBe('print tela.webp');
        expect(renameWithExtension('a.b.c.jpeg', 'jpg')).toBe('a.b.c.jpg');
        expect(renameWithExtension('semextensao', 'webp')).toBe('semextensao.webp');
        expect(renameWithExtension('', 'webp')).toBe('imagem.webp');
    });
    it('formatBytes', () => {
        expect(formatBytes(512)).toBe('512 B');
        expect(formatBytes(300 * 1024)).toBe('300 KB');
        expect(formatBytes(1.5 * 1024 * 1024)).toBe('1,5 MB');
        expect(formatBytes(undefined)).toBe('0 B');
    });
    it('só compacta PNG, JPEG, WebP e BMP (GIF e PDF seguem como estão)', () => {
        expect(isCompressibleImage({ type: 'image/png' })).toBe(true);
        expect(isCompressibleImage({ type: 'image/jpeg' })).toBe(true);
        expect(isCompressibleImage({ type: 'image/webp' })).toBe(true);
        expect(isCompressibleImage({ type: 'image/gif' })).toBe(false);
        expect(isCompressibleImage({ type: 'application/pdf' })).toBe(false);
        expect(isCompressibleImage(null)).toBe(false);
    });
});
