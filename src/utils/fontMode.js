// Fonte do sistema escolhida pelo colaborador (localStorage). Vira o atributo data-font no <html>;
// o index.css troca --font-sans e --font-brand-family conforme o valor. As famílias extras vêm do
// @fontsource (arquivos próprios, baixados só quando a fonte é usada).
export const FONT_STORAGE_KEY = 'hubdesk_font';
export const DEFAULT_FONT = 'new-science';

export const FONTS = {
    'new-science': { id: 'new-science', name: 'New Science', description: 'Fonte da marca (padrão)', sample: "'New Science', system-ui, sans-serif" },
    montserrat: { id: 'montserrat', name: 'Montserrat', description: 'Geométrica e moderna', sample: "'Montserrat Variable', system-ui, sans-serif" },
    inter: { id: 'inter', name: 'Inter', description: 'Ótima para tabelas e dados', sample: "'Inter Variable', system-ui, sans-serif" },
    nunito: { id: 'nunito', name: 'Nunito', description: 'Arredondada e amigável', sample: "'Nunito Variable', system-ui, sans-serif" }
};

export const normalizeFont = (value) => (value && FONTS[value] ? value : DEFAULT_FONT);

export function readSavedFont() {
    try {
        return normalizeFont(localStorage.getItem(FONT_STORAGE_KEY));
    } catch {
        return DEFAULT_FONT;
    }
}

export function applyFont(font, root = typeof document !== 'undefined' ? document.documentElement : null) {
    if (root) root.setAttribute('data-font', normalizeFont(font));
}
