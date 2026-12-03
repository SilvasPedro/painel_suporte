/**
 * Compactação de imagens no navegador, antes do envio.
 *
 * Um print de tela costuma pesar de 300 KB a 3 MB. Aqui ele é reduzido para no máximo 1600 px no lado maior
 * e regravado em WebP (ou JPEG, se o navegador não gerar WebP). Na prática cai para 80 a 200 KB sem perder a leitura.
 * GIF e PDF não passam por aqui (GIF perderia a animação).
 */

export const MAX_IMAGE_SIDE = 1600;
export const IMAGE_QUALITY = 0.82;

const COMPRESSIBLE = /^image\/(png|jpe?g|webp|bmp)$/i;

/** Só estes formatos são regravados; o resto é enviado como está. */
export const isCompressibleImage = (file) => COMPRESSIBLE.test(String(file?.type || ''));

/** Reduz as medidas para caber em `max` pixels no lado maior, sem ampliar e sem distorcer. */
export const fitWithin = (width, height, max = MAX_IMAGE_SIDE) => {
    const w = Number(width);
    const h = Number(height);
    if (!(w > 0) || !(h > 0)) return { width: 0, height: 0 };
    const scale = Math.min(1, max / Math.max(w, h));
    return { width: Math.max(1, Math.round(w * scale)), height: Math.max(1, Math.round(h * scale)) };
};

/** Troca a extensão do nome, mantendo o restante: "print tela.png" -> "print tela.webp". */
export const renameWithExtension = (name, extension) => {
    const base = String(name || 'imagem').replace(/\.[^./\\]+$/, '') || 'imagem';
    return `${base}.${extension}`;
};

const EXTENSION_BY_TYPE = { 'image/webp': 'webp', 'image/jpeg': 'jpg', 'image/png': 'png' };

const loadBitmap = async (file) => {
    if (typeof createImageBitmap === 'function') {
        try { return await createImageBitmap(file); } catch { /* cai para o <img> */ }
    }
    const url = URL.createObjectURL(file);
    try {
        return await new Promise((resolve, reject) => {
            const img = new Image();
            img.onload = () => resolve(img);
            img.onerror = () => reject(new Error('Não foi possível ler a imagem.'));
            img.src = url;
        });
    } finally {
        URL.revokeObjectURL(url);
    }
};

const canvasToBlob = (canvas, type, quality) => new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), type, quality);
});

/**
 * Compacta a imagem. Se o resultado ficar maior que o original e nada foi reduzido, mantém o original.
 * @returns {Promise<{ blob: Blob, name: string, type: string, width: number, height: number, originalSize: number }>}
 */
export const compressImage = async (file, { maxSide = MAX_IMAGE_SIDE, quality = IMAGE_QUALITY } = {}) => {
    const bitmap = await loadBitmap(file);
    const sourceWidth = bitmap.naturalWidth || bitmap.width;
    const sourceHeight = bitmap.naturalHeight || bitmap.height;
    const { width, height } = fitWithin(sourceWidth, sourceHeight, maxSide);

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(bitmap, 0, 0, width, height);
    if (typeof bitmap.close === 'function') bitmap.close();

    let blob = await canvasToBlob(canvas, 'image/webp', quality);
    // Navegador sem WebP devolve PNG: tenta JPEG, sobre fundo branco (JPEG não tem transparência)
    if (!blob || blob.type !== 'image/webp') {
        const flat = document.createElement('canvas');
        flat.width = width;
        flat.height = height;
        const flatCtx = flat.getContext('2d');
        flatCtx.fillStyle = '#ffffff';
        flatCtx.fillRect(0, 0, width, height);
        flatCtx.drawImage(canvas, 0, 0);
        blob = await canvasToBlob(flat, 'image/jpeg', quality);
    }

    const resized = width !== sourceWidth || height !== sourceHeight;
    if (!blob || (!resized && blob.size >= file.size)) {
        return { blob: file, name: file.name, type: file.type, width: sourceWidth, height: sourceHeight, originalSize: file.size };
    }

    const type = blob.type || 'image/jpeg';
    return {
        blob,
        name: renameWithExtension(file.name, EXTENSION_BY_TYPE[type] || 'jpg'),
        type,
        width,
        height,
        originalSize: file.size
    };
};

/** "1,4 MB", "230 KB". */
export const formatBytes = (bytes) => {
    const n = Number(bytes) || 0;
    if (n < 1024) return `${n} B`;
    if (n < 1024 * 1024) return `${Math.round(n / 1024)} KB`;
    return `${(n / (1024 * 1024)).toFixed(1).replace('.', ',')} MB`;
};
