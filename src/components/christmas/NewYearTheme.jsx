import React, { useEffect, useRef, useSyncExternalStore } from 'react';
import { getActiveSeason, subscribeSeason } from '../../utils/seasonMode';

// Tema de Ano Novo: confete dourado, prata e vermelho caindo devagar + faíscas ao passar o mouse em botões.
// Mesmo cuidado de desempenho da neve: canvas em meia resolução, formas agrupadas por cor,
// pausa com diálogo aberto/aba oculta e qualidade adaptativa (menos confete, depois desligado).
const COLORS = ['255,196,61', '255,224,138', '226,232,240', '228,0,43', '255,255,255'];
const HOVER_SELECTOR = 'button, a[href], [role="button"], [data-xmas-hover]';
const HOVER_COOLDOWN_MS = 900;
const MAX_SPARKS = 30;

const rand = (min, max) => min + Math.random() * (max - min);

function makePiece(width, height, anywhere) {
    return {
        x: rand(0, width),
        y: anywhere ? rand(0, height) : rand(-20, -2),
        w: rand(4, 8),
        h: rand(2, 4),
        vy: rand(22, 48),
        sway: rand(6, 20),
        phase: rand(0, Math.PI * 2),
        speed: rand(0.5, 1.4),
        rot: rand(0, Math.PI * 2),
        spin: rand(-3, 3),
        color: Math.floor(Math.random() * COLORS.length)
    };
}

export default function NewYearTheme() {
    const active = useSyncExternalStore(subscribeSeason, () => getActiveSeason() === 'newyear', () => false);
    const canvasRef = useRef(null);

    useEffect(() => {
        if (!active) return undefined;
        const canvas = canvasRef.current;
        if (!canvas) return undefined;
        if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return undefined;

        const ctx = canvas.getContext('2d');
        const scale = 0.5; // meia resolução: 4x menos pixels para a GPU a cada frame
        let width = 0;
        let height = 0;
        let pieces = [];
        const sparks = [];
        let raf = 0;
        let last = 0;
        let frame = 0;
        let quality = 0;
        let emaMs = 16.7;
        let lastNow = 0;
        let paused = false;
        let cleared = false;

        const resize = () => {
            const w = window.innerWidth;
            const h = window.innerHeight;
            if (w === width && h === height) return;
            width = w;
            height = h;
            canvas.width = Math.round(w * scale);
            canvas.height = Math.round(h * scale);
            const count = Math.round(Math.min(80, Math.max(30, (w * h) / 22000)) * (quality === 1 ? 0.4 : 1));
            pieces = Array.from({ length: count }, () => makePiece(w, h, true));
        };
        resize();

        const step = (now) => {
            raf = requestAnimationFrame(step);
            if (document.hidden) {
                last = now;
                lastNow = 0;
                return;
            }
            if (window.innerWidth !== width || window.innerHeight !== height) resize();
            if (!width || !height) return;

            if (lastNow) {
                emaMs = emaMs * 0.95 + Math.min(100, now - lastNow) * 0.05;
                if (frame > 0 && frame % 120 === 0 && emaMs > 24) {
                    quality += 1;
                    emaMs = 16.7;
                    if (quality >= 2) {
                        ctx.clearRect(0, 0, canvas.width, canvas.height);
                        cancelAnimationFrame(raf);
                        return;
                    }
                    pieces = pieces.slice(0, Math.ceil(pieces.length * 0.4));
                }
            }
            lastNow = now;
            const dt = Math.min(0.05, (now - (last || now)) / 1000);
            last = now;
            frame++;

            if (frame % 15 === 1) {
                paused = !!document.querySelector('[aria-modal="true"]') || document.documentElement.dataset.perf === 'lite';
            }
            if (paused) {
                lastNow = 0;
                if (!cleared) { ctx.clearRect(0, 0, canvas.width, canvas.height); cleared = true; }
                return;
            }
            cleared = false;

            ctx.setTransform(1, 0, 0, 1, 0, 0);
            ctx.clearRect(0, 0, canvas.width, canvas.height);

            for (const p of pieces) {
                p.phase += dt * p.speed;
                p.y += p.vy * dt;
                p.x += Math.sin(p.phase) * p.sway * dt;
                p.rot += p.spin * dt;
                if (p.y > height + 10) Object.assign(p, makePiece(width, height, false));
            }

            // Uma passada por cor: troca o fillStyle só 5 vezes por frame
            for (let c = 0; c < COLORS.length; c++) {
                ctx.fillStyle = `rgba(${COLORS[c]},0.85)`;
                for (const p of pieces) {
                    if (p.color !== c) continue;
                    const cos = Math.cos(p.rot) * scale;
                    const sin = Math.sin(p.rot) * scale;
                    // Achatamento simula o confete girando no ar (virando de lado)
                    const flip = Math.abs(Math.cos(p.phase * 2));
                    ctx.setTransform(cos, sin, -sin * flip, cos * flip, p.x * scale, p.y * scale);
                    ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
                }
            }

            if (sparks.length) {
                ctx.setTransform(scale, 0, 0, scale, 0, 0);
                ctx.fillStyle = 'rgba(255,214,90,0.9)';
                for (let i = sparks.length - 1; i >= 0; i--) {
                    const s = sparks[i];
                    s.life -= dt;
                    if (s.life <= 0) { sparks.splice(i, 1); continue; }
                    s.x += s.vx * dt;
                    s.y += s.vy * dt;
                    s.vy += 40 * dt;
                    const r = s.size * Math.min(1, s.life / s.max);
                    ctx.fillRect(s.x - r, s.y - r, r * 2, r * 2);
                }
            }
        };
        raf = requestAnimationFrame(step);

        const cooldown = new WeakMap();
        const onOver = (e) => {
            const el = e.target?.closest?.(HOVER_SELECTOR);
            if (!el || el.disabled || el.contains(e.relatedTarget)) return;
            const t = performance.now();
            if (t - (cooldown.get(el) || 0) < HOVER_COOLDOWN_MS) return;
            cooldown.set(el, t);
            const rect = el.getBoundingClientRect();
            if (rect.width < 16 || rect.height < 12 || rect.width > 520) return;
            for (let i = 0; i < 5 && sparks.length < MAX_SPARKS; i++) {
                const life = rand(0.5, 0.9);
                sparks.push({
                    x: rect.left + rand(0.1, 0.9) * rect.width,
                    y: rect.top + rand(0, 4),
                    vx: rand(-30, 30),
                    vy: rand(-60, -20),
                    size: rand(1.2, 2.2),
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
    }, [active]);

    if (!active) return null;
    return (
        <canvas
            ref={canvasRef}
            aria-hidden="true"
            data-christmas-snow
            style={{ position: 'fixed', inset: 0, width: '100%', height: '100%', pointerEvents: 'none', zIndex: 45 }}
        />
    );
}
