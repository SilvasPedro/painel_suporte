import React, { useEffect, useRef, useSyncExternalStore } from 'react';
import { useLocation } from 'react-router-dom';
import {
    getChristmas,
    subscribeChristmas,
    applyChristmas,
    createPile,
    addSnow,
    smoothPile,
    PILE_STEP,
    PILE_MAX
} from '../../utils/christmasMode';
import { startChristmasFrames } from '../../utils/christmasFrames';

// Elementos que soltam flocos ao receber o cursor.
const HOVER_SELECTOR = 'button, a[href], [role="button"], [data-xmas-hover]';
const HOVER_COOLDOWN_MS = 900;
const MAX_BURST_PARTICLES = 36;
// Telas sempre escuras (o fundo não segue o data-theme): neve branca.
const DARK_ROUTES = ['/login', '/inactive'];

const rand = (min, max) => min + Math.random() * (max - min);

function makeFlake(width, height, anywhere) {
    const r = rand(0.8, 2.6);
    return {
        x: rand(0, width),
        y: anywhere ? rand(0, height) : rand(-20, -2),
        r,
        vy: 16 + r * 13 + rand(0, 14), // flocos maiores caem mais rápido (profundidade)
        sway: rand(4, 16),
        phase: rand(0, Math.PI * 2),
        speed: rand(0.4, 1),
        alpha: 0.35 + (r / 2.6) * 0.5
    };
}

function drawCrystal(ctx, x, y, size, rot) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.beginPath();
    for (let k = 0; k < 3; k++) {
        const a = (k * Math.PI) / 3;
        ctx.moveTo(Math.cos(a) * -size, Math.sin(a) * -size);
        ctx.lineTo(Math.cos(a) * size, Math.sin(a) * size);
    }
    ctx.stroke();
    ctx.restore();
}

// Camada fixa de neve: flocos caindo, monte de neve acumulando no rodapé e
// flocos extras ao passar o mouse em botões e links. Um único canvas, sem dependências.
export default function ChristmasTheme() {
    const enabled = useSyncExternalStore(subscribeChristmas, getChristmas, () => false);
    const { pathname } = useLocation();
    const canvasRef = useRef(null);
    const forceDarkRef = useRef(false);

    useEffect(() => {
        forceDarkRef.current = DARK_ROUTES.some((r) => pathname.startsWith(r));
    }, [pathname]);

    useEffect(() => {
        applyChristmas(enabled);
        return () => applyChristmas(false);
    }, [enabled]);

    // Moldura de folhas e leds nas fotos de perfil (vale mesmo com "reduzir movimento": os leds ficam parados)
    useEffect(() => {
        if (!enabled) return undefined;
        return startChristmasFrames();
    }, [enabled]);

    useEffect(() => {
        if (!enabled) return undefined;
        const canvas = canvasRef.current;
        if (!canvas) return undefined;
        const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
        if (reduceMotion) return undefined;

        const ctx = canvas.getContext('2d');
        // Neve é feita de formas suaves: o canvas roda em meia resolução e o navegador estica (4x menos pixels
        // para enviar à GPU a cada frame, o que pesa muito em placas de vídeo integradas).
        let dpr = 0.5;
        // Qualidade adaptativa: 0 = normal, 1 = menos flocos, 2 = neve desligada (se o aparelho não acompanha)
        let quality = 0;
        let emaMs = 16.7;
        let lastNow = 0;
        let width = 0;
        let height = 0;
        let flakes = [];
        let pile = createPile(1);
        const bursts = [];
        let raf = 0;
        let last = 0;
        let frame = 0;
        let modalOpen = false;
        let cleared = false;

        const resize = () => {
            const w = window.innerWidth;
            const h = window.innerHeight;
            if (w === width && h === height) return;
            const old = pile;
            width = w;
            height = h;
            canvas.width = Math.round(w * dpr);
            canvas.height = Math.round(h * dpr);
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            const count = Math.round(Math.min(70, Math.max(28, (w * h) / 24000)) * (quality === 1 ? 0.4 : 1));
            flakes = Array.from({ length: count }, () => makeFlake(w, h, true));
            pile = createPile(w);
            // Preserva o acúmulo existente ao redimensionar.
            for (let i = 0; i < pile.length; i++) {
                pile[i] = old[Math.min(old.length - 1, Math.round((i / pile.length) * old.length))] || 0;
            }
        };
        resize();

        const isDarkScene = () =>
            forceDarkRef.current || document.documentElement.getAttribute('data-theme') === 'dark';

        // O monte de neve (com sombra suave) é desenhado num canvas pequeno e só refeito quando muda;
        // a cada frame o canvas principal apenas copia essa faixa (shadowBlur por frame era o item mais caro).
        const pileCanvas = document.createElement('canvas');
        const pileCtx = pileCanvas.getContext('2d');
        const PILE_H = PILE_MAX + 10;
        let pileVisible = false;
        let pileDark = null;

        const renderPile = (dark) => {
            let peak = 0;
            for (let i = 0; i < pile.length; i++) if (pile[i] > peak) peak = pile[i];
            pileVisible = peak >= 0.4;
            if (!pileVisible) return;
            if (pileCanvas.width !== Math.round(width * dpr) || pileCanvas.height !== Math.round(PILE_H * dpr)) {
                pileCanvas.width = Math.round(width * dpr);
                pileCanvas.height = Math.round(PILE_H * dpr);
            }
            pileCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
            pileCtx.clearRect(0, 0, width, PILE_H);
            pileCtx.beginPath();
            pileCtx.moveTo(0, PILE_H);
            for (let i = 0; i < pile.length; i++) pileCtx.lineTo(i * PILE_STEP, PILE_H - pile[i]);
            pileCtx.lineTo(width, PILE_H);
            pileCtx.closePath();
            const grad = pileCtx.createLinearGradient(0, PILE_H - PILE_MAX, 0, PILE_H);
            grad.addColorStop(0, dark ? 'rgba(255,255,255,0.92)' : 'rgba(255,255,255,0.98)');
            grad.addColorStop(1, dark ? 'rgba(214,228,246,0.9)' : 'rgba(221,234,250,0.95)');
            pileCtx.fillStyle = grad;
            pileCtx.shadowColor = dark ? 'rgba(186,214,255,0.35)' : 'rgba(96,140,200,0.35)';
            pileCtx.shadowBlur = 6;
            pileCtx.shadowOffsetY = -1;
            pileCtx.fill();
            pileCtx.shadowColor = 'transparent';
            pileCtx.shadowBlur = 0;
            pileCtx.shadowOffsetY = 0;
        };

        const drawPile = () => {
            if (!pileVisible) return;
            ctx.drawImage(pileCanvas, 0, 0, pileCanvas.width, pileCanvas.height, 0, height - PILE_H, width, PILE_H);
        };

        const step = (now) => {
            raf = requestAnimationFrame(step);
            if (document.hidden) {
                last = now;
                lastNow = 0;
                return;
            }
            if (window.innerWidth !== width || window.innerHeight !== height) resize();
            if (!width || !height) return;

            // Mede o tempo real dos frames; se o aparelho não acompanha, reduz a neve e, em último caso, desliga
            if (lastNow) {
                emaMs = emaMs * 0.95 + Math.min(100, now - lastNow) * 0.05;
                if (frame > 0 && frame % 120 === 0 && emaMs > 24) {
                    quality += 1;
                    emaMs = 16.7;
                    if (quality >= 2) {
                        ctx.clearRect(0, 0, width, height);
                        cancelAnimationFrame(raf);
                        return;
                    }
                    flakes = flakes.slice(0, Math.ceil(flakes.length * 0.4));
                }
            }
            lastNow = now;
            const dt = Math.min(0.05, (now - (last || now)) / 1000);
            last = now;
            frame++;

            // Com um diálogo aberto a neve fica escondida atrás do fundo escuro: não gasta GPU/CPU animando por baixo
            if (frame % 15 === 1) {
                modalOpen = !!document.querySelector('[aria-modal="true"]') || document.documentElement.dataset.perf === 'lite';
            }
            if (modalOpen) {
                lastNow = 0;
                if (!cleared) { ctx.clearRect(0, 0, width, height); cleared = true; }
                return;
            }
            cleared = false;

            const dark = isDarkScene();
            ctx.clearRect(0, 0, width, height);

            // Cor dos flocos: branco no escuro; azul-gelo nos temas claros para não sumir no fundo.
            const rgb = dark ? '255,255,255' : '120,165,225';
            const buckets = [[], [], [], []];
            for (const f of flakes) {
                f.phase += dt * f.speed;
                f.y += f.vy * dt;
                f.x += Math.sin(f.phase) * f.sway * dt + 3 * dt;
                if (f.x > width + 4) f.x = -4;
                if (f.x < -4) f.x = width + 4;

                const col = Math.min(pile.length - 1, Math.max(0, Math.round(f.x / PILE_STEP)));
                if (f.y >= height - pile[col] - 1) {
                    // Pousou: acumula um pouquinho (flocos maiores acumulam mais) e volta ao topo.
                    // Telas largas têm mais colunas para cobrir: escala com a largura para o ritmo ser parecido.
                    addSnow(pile, f.x, (0.45 + f.r * 0.3) * Math.min(3, Math.max(0.7, width / 800)));
                    Object.assign(f, makeFlake(width, height, false));
                    continue;
                }
                buckets[Math.min(3, Math.floor(f.alpha * 4))].push(f);
            }
            // Um único traçado por faixa de transparência (em vez de um por floco)
            for (let b = 0; b < 4; b++) {
                if (!buckets[b].length) continue;
                ctx.fillStyle = `rgba(${rgb},${(b + 0.5) / 4.4})`;
                ctx.beginPath();
                for (const f of buckets[b]) {
                    ctx.moveTo(f.x + f.r, f.y);
                    ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
                }
                ctx.fill();
            }
            if (frame % 6 === 0) {
                smoothPile(pile);
                renderPile(dark);
                pileDark = dark;
            } else if (pileDark !== null && pileDark !== dark) {
                renderPile(dark);
                pileDark = dark;
            }
            drawPile();

            // Flocos de hover (cristais pequenos que descem e somem).
            if (bursts.length) {
                ctx.lineWidth = 1;
                ctx.lineCap = 'round';
                for (let i = bursts.length - 1; i >= 0; i--) {
                    const p = bursts[i];
                    p.life -= dt;
                    if (p.life <= 0) {
                        bursts.splice(i, 1);
                        continue;
                    }
                    p.x += p.vx * dt;
                    p.y += p.vy * dt;
                    p.rot += p.spin * dt;
                    const a = Math.min(1, p.life / p.max) * 0.9;
                    ctx.strokeStyle = dark ? `rgba(226,238,255,${a})` : `rgba(96,150,220,${a})`;
                    drawCrystal(ctx, p.x, p.y, p.size, p.rot);
                }
            }
        };
        raf = requestAnimationFrame(step);

        // Hover: solta de 3 a 4 flocos pela borda de cima do elemento.
        const cooldown = new WeakMap();
        const onOver = (e) => {
            const el = e.target?.closest?.(HOVER_SELECTOR);
            if (!el || el.disabled || el.contains(e.relatedTarget)) return;
            const t = performance.now();
            if (t - (cooldown.get(el) || 0) < HOVER_COOLDOWN_MS) return;
            cooldown.set(el, t);
            const rect = el.getBoundingClientRect();
            if (rect.width < 16 || rect.height < 12 || rect.width > 520) return;
            const n = 3 + Math.round(Math.random());
            for (let i = 0; i < n && bursts.length < MAX_BURST_PARTICLES; i++) {
                const life = rand(0.9, 1.5);
                bursts.push({
                    x: rect.left + rand(0.1, 0.9) * rect.width,
                    y: rect.top + rand(-2, 4),
                    vx: rand(-9, 9),
                    vy: rand(14, 30),
                    size: rand(2.4, 4.2),
                    rot: rand(0, Math.PI),
                    spin: rand(-1.2, 1.2),
                    life,
                    max: life
                });
            }
        };

        window.addEventListener('resize', resize);
        document.addEventListener('pointerover', onOver, true);
        return () => {
            cancelAnimationFrame(raf);
            window.removeEventListener('resize', resize);
            document.removeEventListener('pointerover', onOver, true);
        };
    }, [enabled]);

    if (!enabled) return null;
    return (
        <canvas
            ref={canvasRef}
            aria-hidden="true"
            data-christmas-snow
            style={{ position: 'fixed', inset: 0, width: '100%', height: '100%', pointerEvents: 'none', zIndex: 45 }}
        />
    );
}
