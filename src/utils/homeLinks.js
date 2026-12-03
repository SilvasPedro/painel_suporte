/**
 * Central de links da Home: categorias e links dos sistemas usados no dia a dia do suporte.
 *
 * Tudo fica em um único documento (system_settings/home_links):
 *   { categories: [{ id, name }], links: [{ id, name, url, categoryId, icon }], updatedAt }
 *
 * O ícone de um link é uma referência em texto (campo `icon`):
 *   ''                  -> favicon do próprio site (automático)
 *   'lucide:NomeDoIcone' -> um ícone da lista ICON_CATALOG
 *   'https://...'       -> endereço de uma imagem
 */

export const HOME_LINKS_COLLECTION = 'system_settings';
export const HOME_LINKS_DOC_ID = 'home_links';

export const MAX_NAME = 40;
export const MAX_CATEGORY = 28;
export const MAX_LINKS = 200;
export const MAX_CATEGORIES = 30;
export const UNCATEGORIZED_ID = '__sem_categoria__';
export const UNCATEGORIZED_NAME = 'Outros';

/** Nomes (lucide-react) que podem ser escolhidos como ícone. O mapa de componentes fica na tela. */
export const ICON_CATALOG = [
    'Globe', 'Link', 'Headphones', 'MessageCircle', 'MessagesSquare', 'Mail', 'Phone', 'Wifi',
    'Router', 'Server', 'Database', 'Monitor', 'Cloud', 'Shield', 'ShieldCheck', 'Lock', 'KeyRound',
    'Users', 'UserCog', 'ClipboardList', 'FileText', 'FileSpreadsheet', 'BookOpen', 'GraduationCap',
    'Calendar', 'Clock', 'BarChart3', 'LineChart', 'Map', 'Wrench', 'Terminal', 'Code2',
    'Ticket', 'LifeBuoy', 'Bell', 'Video', 'Radio', 'Package', 'CreditCard', 'Briefcase'
];

// Troca caracteres de controle (código < 32 ou 127) pelo texto de replacement
const stripControl = (value, replacement = '') =>
    Array.from(String(value ?? '')).map(ch => (ch.charCodeAt(0) < 32 || ch.charCodeAt(0) === 127 ? replacement : ch)).join('');

const cleanText = (value, max) =>
    stripControl(value, ' ').replace(/\s+/g, ' ').trim().slice(0, max).trim();

export const cleanLinkName = (value) => cleanText(value, MAX_NAME);
export const cleanCategoryName = (value) => cleanText(value, MAX_CATEGORY);

/**
 * Endereço seguro: só http/https. Sem protocolo, assume https.
 * Devolve o endereço normalizado ou '' se inválido (bloqueia javascript:, data:, etc.).
 */
export const normalizeUrl = (value) => {
    const raw = stripControl(value).trim();
    if (!raw) return '';
    const hasScheme = /^[a-z][a-z0-9+.-]*:/i.test(raw);
    const isHostWithPort = /^[a-z0-9.-]+:\d+(\/|$)/i.test(raw); // ex.: localhost:3000
    if (hasScheme && !isHostWithPort && !/^https?:\/\//i.test(raw)) return ''; // javascript:, data:, ftp:...
    const withProtocol = /^https?:\/\//i.test(raw) ? raw : `https://${raw.replace(/^\/\//, '')}`;
    try {
        const parsed = new URL(withProtocol);
        if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return '';
        if (!parsed.hostname || (!parsed.hostname.includes('.') && parsed.hostname !== 'localhost')) return '';
        return parsed.toString();
    } catch {
        return '';
    }
};

/** Referência de ícone válida ou '' (automático). */
export const normalizeIconRef = (value) => {
    const raw = String(value ?? '').trim();
    if (!raw) return '';
    if (raw.startsWith('lucide:')) {
        const name = raw.slice(7);
        return ICON_CATALOG.includes(name) ? raw : '';
    }
    const url = normalizeUrl(raw);
    return url.startsWith('https://') || url.startsWith('http://') ? url : '';
};

export const parseIconRef = (value) => {
    const ref = normalizeIconRef(value);
    if (!ref) return { type: 'auto' };
    if (ref.startsWith('lucide:')) return { type: 'lucide', name: ref.slice(7) };
    return { type: 'image', url: ref };
};

/** Favicon do site do link (serviço público de favicons do Google). */
export const faviconUrl = (linkUrl) => {
    const safe = normalizeUrl(linkUrl);
    if (!safe) return '';
    try {
        return `https://www.google.com/s2/favicons?sz=128&domain=${encodeURIComponent(new URL(safe).hostname)}`;
    } catch {
        return '';
    }
};

export const newId = (prefix = 'id') =>
    `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;

const isPlainObject = (v) => Boolean(v) && typeof v === 'object' && !Array.isArray(v);

/** Aceita qualquer dado salvo e devolve sempre { categories, links } válidos. */
export const normalizeHomeLinks = (raw) => {
    const data = isPlainObject(raw) ? raw : {};

    const seenCat = new Set();
    const categories = [];
    (Array.isArray(data.categories) ? data.categories : []).forEach((c) => {
        const id = typeof c?.id === 'string' ? c.id : '';
        const name = cleanCategoryName(c?.name);
        if (!id || !name || seenCat.has(id) || categories.length >= MAX_CATEGORIES) return;
        seenCat.add(id);
        categories.push({ id, name });
    });

    const seenLink = new Set();
    const links = [];
    (Array.isArray(data.links) ? data.links : []).forEach((l) => {
        const id = typeof l?.id === 'string' ? l.id : '';
        const name = cleanLinkName(l?.name);
        const url = normalizeUrl(l?.url);
        if (!id || !name || !url || seenLink.has(id) || links.length >= MAX_LINKS) return;
        seenLink.add(id);
        links.push({
            id,
            name,
            url,
            categoryId: seenCat.has(l?.categoryId) ? l.categoryId : '',
            icon: normalizeIconRef(l?.icon)
        });
    });

    return { categories, links };
};

/**
 * Seções para a tela: cada categoria (na ordem cadastrada) com seus links, e "Outros" para links sem
 * categoria. Categorias vazias não aparecem (a não ser que includeEmpty seja true, usado na gestão).
 */
export const groupLinksByCategory = (data, { includeEmpty = false, query = '' } = {}) => {
    const { categories, links } = normalizeHomeLinks(data);
    const q = String(query || '').trim().toLowerCase();
    const matches = (l) => !q || l.name.toLowerCase().includes(q);

    const sections = categories.map(cat => ({
        id: cat.id,
        name: cat.name,
        links: links.filter(l => l.categoryId === cat.id && matches(l))
    }));
    const loose = links.filter(l => !l.categoryId && matches(l));
    if (loose.length > 0 || (includeEmpty && !q && links.length === 0 && categories.length === 0)) {
        sections.push({ id: UNCATEGORIZED_ID, name: UNCATEGORIZED_NAME, links: loose });
    }
    return includeEmpty ? sections : sections.filter(s => s.links.length > 0);
};

/**
 * Sobe (-1) ou desce (+1) uma categoria. A ordem da lista é a ordem dos grupos na Central de Links.
 * Devolve a mesma lista quando o movimento não é possível (id desconhecido ou já na ponta).
 */
export const moveCategory = (categories, categoryId, direction) => {
    const list = Array.isArray(categories) ? categories : [];
    const from = list.findIndex(c => c.id === categoryId);
    const to = from + direction;
    if (from < 0 || to < 0 || to >= list.length) return list;
    const next = [...list];
    [next[from], next[to]] = [next[to], next[from]];
    return next;
};

/** Primeiro nome para a saudação. */
export const firstName = (fullName, fallback = 'Usuário') => {
    const name = cleanText(fullName, 80);
    return name ? name.split(' ')[0] : fallback;
};
