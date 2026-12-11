// Monitor de desempenho: se o aparelho não acompanha a taxa de atualização do monitor durante a
// rolagem/interação, liga o "modo leve" (html[data-perf="lite"]), que desliga animações, transições e a
// neve de Natal (ver index.css). Preferência fica no localStorage e pode ser forçada pela URL:
//   ?perf=lite  -> sempre leve      ?perf=full -> nunca leve      ?perf=auto -> automático (padrão)
export const PERF_STORAGE_KEY = 'hubdesk_perf';
const WARMUP_MS = 8000; // ignora o carregamento inicial (módulos lazy, Firestore)
const WINDOW_MS = 1500; // duração de cada janela de medição
const COOLDOWN_MS = 4000; // intervalo mínimo entre janelas
const BAD_WINDOWS_TO_TRIGGER = 3;

const read = () => { try { return localStorage.getItem(PERF_STORAGE_KEY); } catch { return null; } };
const write = (v) => { try { localStorage.setItem(PERF_STORAGE_KEY, v); } catch { /* sem storage */ } };

export const applyPerf = (lite, root = typeof document !== 'undefined' ? document.documentElement : null) => {
    if (!root) return;
    if (lite) root.setAttribute('data-perf', 'lite');
    else root.removeAttribute('data-perf');
};

// Mediana de uma lista de números
const median = (arr) => {
    const a = [...arr].sort((x, y) => x - y);
    return a[Math.floor(a.length / 2)] || 0;
};

// Uma janela é "ruim" quando o frame típico passa de ~28ms (abaixo de ~36fps) ou 1,7x o intervalo do monitor
export const isBadWindow = (deltas, frameMs) => {
    if (deltas.length < 12) return false;
    const typical = median(deltas);
    const p90 = [...deltas].sort((x, y) => x - y)[Math.floor(deltas.length * 0.9)];
    return typical > Math.max(28, frameMs * 1.7) || p90 > 50;
};

export function initPerfMonitor() {
    if (typeof window === 'undefined') return;

    const param = new URLSearchParams(window.location.search).get('perf');
    if (param === 'lite' || param === 'full' || param === 'auto') write(param);
    const mode = read() || 'auto';

    if (mode === 'lite') { applyPerf(true); return; }
    if (mode === 'full') { applyPerf(false); return; }
    if (read() === 'auto-lite') applyPerf(true); // modo automático já decidiu antes

    const startedAt = performance.now();
    let sampling = false;
    let lastWindowEnd = 0;
    let bad = 0;
    let frameMs = 16.7; // estimado a partir do melhor frame observado

    const sample = () => {
        if (sampling || document.hidden) return;
        const t = performance.now();
        if (t - startedAt < WARMUP_MS || t - lastWindowEnd < COOLDOWN_MS) return;
        sampling = true;
        const deltas = [];
        let prev = 0;
        const tick = (now) => {
            if (prev) deltas.push(now - prev);
            prev = now;
            if (document.hidden) { sampling = false; return; }
            if (now - t < WINDOW_MS) { requestAnimationFrame(tick); return; }
            sampling = false;
            lastWindowEnd = performance.now();
            const best = Math.min(...deltas);
            if (best > 4 && best < frameMs) frameMs = best;
            bad = isBadWindow(deltas, frameMs) ? bad + 1 : Math.max(0, bad - 1);
            if (bad >= BAD_WINDOWS_TO_TRIGGER) {
                applyPerf(true);
                write('auto-lite');
                window.removeEventListener('scroll', sample, true);
                window.removeEventListener('pointerdown', sample, true);
                console.info('[perf] Modo leve ativado automaticamente. Use ?perf=full para desativar.');
            }
        };
        requestAnimationFrame(tick);
    };

    // Só mede quando há interação (rolagem ou clique): parado, o frame é sempre bom e não diz nada
    window.addEventListener('scroll', sample, { capture: true, passive: true });
    window.addEventListener('pointerdown', sample, { capture: true, passive: true });
}
