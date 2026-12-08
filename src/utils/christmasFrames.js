// Moldura de Natal (folhas e leds) nas fotos de perfil, só com o tema de Natal ligado.
// As fotos são renderizadas em vários lugares, sempre como <img class="object-cover w-full h-full"> dentro
// de uma moldura arredondada. Em vez de mexer em cada tela, o observador marca essas molduras com
// data-xmas-frame="circle|soft" e o index.css desenha a guirlanda (html[data-christmas="on"] [data-xmas-frame]).
export const FRAME_ATTR = 'data-xmas-frame';
const POS_ATTR = 'data-xmas-frame-pos';
const MIN_SIZE = 28;
const MAX_SIZE = 220;

// Moldura de avatar = quadrada ou quase, de tamanho razoável e bem arredondada.
// Miniaturas de anexo e imagens de conteúdo têm cantos pequenos e ficam de fora.
// Devolve 'circle' (círculo), 'soft' (quadrado arredondado) ou null (não é avatar).
export function getFrameShape({ width, height, radius }) {
    if (!(width >= MIN_SIZE && height >= MIN_SIZE && width <= MAX_SIZE && height <= MAX_SIZE)) return null;
    const ratio = width / height;
    if (ratio < 0.85 || ratio > 1.18) return null;
    const side = Math.min(width, height);
    if (radius >= side * 0.45) return 'circle';
    if (radius >= side * 0.3) return 'soft';
    return null;
}

function markFrame(img) {
    const frame = img.parentElement;
    if (!frame || frame.hasAttribute(FRAME_ATTR)) return;
    const cs = getComputedStyle(frame);
    const rect = frame.getBoundingClientRect();
    const shape = getFrameShape({
        width: rect.width,
        height: rect.height,
        radius: parseFloat(cs.borderTopLeftRadius) || 0
    });
    if (!shape) return;
    frame.setAttribute(FRAME_ATTR, shape);
    // A guirlanda é absoluta: a moldura precisa ser o ponto de referência (sem mexer em quem já é posicionada).
    if (cs.position === 'static') {
        frame.style.position = 'relative';
        frame.setAttribute(POS_ATTR, '');
    }
}

const AVATAR_IMG = 'img.object-cover';

function scan(root) {
    if (root.nodeType !== 1) return;
    if (root.matches?.(AVATAR_IMG)) markFrame(root);
    root.querySelectorAll?.(AVATAR_IMG).forEach(markFrame);
}

// Liga o observador; devolve a função que desliga e limpa as marcas.
export function startChristmasFrames(root = document.body) {
    if (typeof MutationObserver === 'undefined' || !root) return () => {};
    scan(root);

    const pending = new Set();
    let scheduled = false;
    const flush = () => {
        scheduled = false;
        pending.forEach((n) => { if (n.isConnected) scan(n); });
        pending.clear();
    };
    const observer = new MutationObserver((muts) => {
        for (const m of muts) m.addedNodes.forEach((n) => { if (n.nodeType === 1) pending.add(n); });
        if (pending.size && !scheduled) {
            scheduled = true;
            requestAnimationFrame(flush);
        }
    });
    observer.observe(root, { childList: true, subtree: true });

    return () => {
        observer.disconnect();
        root.querySelectorAll(`[${FRAME_ATTR}]`).forEach((el) => {
            el.removeAttribute(FRAME_ATTR);
            if (el.hasAttribute(POS_ATTR)) {
                el.style.position = '';
                el.removeAttribute(POS_ATTR);
            }
        });
    };
}
