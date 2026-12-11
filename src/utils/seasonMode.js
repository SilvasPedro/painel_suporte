// Estilização sazonal: o colaborador escolhe "Automático" (pela data), "Nenhum", "Natal" ou "Ano Novo".
// A escolha fica no localStorage (hubdesk_season). Natal e Ano Novo nunca ficam ligados ao mesmo tempo.
export const SEASON_STORAGE_KEY = 'hubdesk_season';
const LEGACY_CHRISTMAS_KEY = 'hubdesk_christmas'; // versões anteriores guardavam só on/off do Natal

export const SEASON_CHOICES = ['auto', 'none', 'christmas', 'newyear'];

// Automático: Natal de 1º a 26/12; Ano Novo de 27/12 a 6/01; fora disso, nada.
export function resolveAutoSeason(date = new Date()) {
    const month = date.getMonth();
    const day = date.getDate();
    if (month === 11) return day <= 26 ? 'christmas' : 'newyear';
    if (month === 0 && day <= 6) return 'newyear';
    return 'none';
}

export const normalizeSeason = (value) => (SEASON_CHOICES.includes(value) ? value : 'auto');

export function readSavedSeason() {
    try {
        const saved = localStorage.getItem(SEASON_STORAGE_KEY);
        if (saved) return normalizeSeason(saved);
        const legacy = localStorage.getItem(LEGACY_CHRISTMAS_KEY);
        if (legacy === 'on') return 'christmas';
        if (legacy === 'off') return 'none';
    } catch {
        // localStorage indisponível: segue o automático
    }
    return 'auto';
}

let choice = typeof window === 'undefined' ? 'auto' : readSavedSeason();
const listeners = new Set();

export const getSeasonChoice = () => choice;
// Estação realmente ativa agora: 'christmas' | 'newyear' | 'none'
export const getActiveSeason = () => (choice === 'auto' ? resolveAutoSeason() : choice);
export const subscribeSeason = (fn) => {
    listeners.add(fn);
    return () => listeners.delete(fn);
};

// Reflete a estação no <html> (o index.css e os componentes de efeito leem estes atributos)
export function applySeason(active = getActiveSeason(), root = typeof document !== 'undefined' ? document.documentElement : null) {
    if (!root) return;
    if (active === 'christmas') root.setAttribute('data-christmas', 'on');
    else root.removeAttribute('data-christmas');
    if (active === 'newyear') root.setAttribute('data-newyear', 'on');
    else root.removeAttribute('data-newyear');
}

export function setSeason(value) {
    choice = normalizeSeason(value);
    applySeason();
    try {
        localStorage.setItem(SEASON_STORAGE_KEY, choice);
    } catch {
        // Ignora erro ao salvar
    }
    listeners.forEach((fn) => fn());
}
