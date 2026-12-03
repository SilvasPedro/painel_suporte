import { describe, it, expect } from 'vitest';
import {
    normalizeUrl, normalizeIconRef, parseIconRef, faviconUrl, normalizeHomeLinks,
    groupLinksByCategory, firstName, cleanLinkName, UNCATEGORIZED_ID, moveCategory
} from './homeLinks';

describe('normalizeUrl', () => {
    it('assume https quando não há protocolo', () => {
        expect(normalizeUrl('exemplo.com.br/painel')).toBe('https://exemplo.com.br/painel');
    });
    it('mantém http e https', () => {
        expect(normalizeUrl('http://intranet.local.net')).toBe('http://intranet.local.net/');
        expect(normalizeUrl('https://a.com')).toBe('https://a.com/');
    });
    it('aceita localhost com porta', () => {
        expect(normalizeUrl('localhost:3000')).toBe('https://localhost:3000/');
    });
    it('bloqueia protocolos perigosos e entradas inválidas', () => {
        expect(normalizeUrl('javascript:alert(1)')).toBe('');
        expect(normalizeUrl('data:text/html,<b>x</b>')).toBe('');
        expect(normalizeUrl('ftp://a.com')).toBe('');
        expect(normalizeUrl('')).toBe('');
        expect(normalizeUrl('semponto')).toBe('');
    });
});

describe('ícones', () => {
    it('aceita ícone do catálogo, imagem http(s) e vazio', () => {
        expect(normalizeIconRef('lucide:Wifi')).toBe('lucide:Wifi');
        expect(normalizeIconRef('https://cdn.x.com/i.png')).toBe('https://cdn.x.com/i.png');
        expect(normalizeIconRef('')).toBe('');
    });
    it('rejeita ícone fora do catálogo e esquemas inseguros', () => {
        expect(normalizeIconRef('lucide:Inexistente')).toBe('');
        expect(normalizeIconRef('javascript:alert(1)')).toBe('');
    });
    it('classifica a referência', () => {
        expect(parseIconRef('')).toEqual({ type: 'auto' });
        expect(parseIconRef('lucide:Mail')).toEqual({ type: 'lucide', name: 'Mail' });
        expect(parseIconRef('https://a.com/i.svg').type).toBe('image');
    });
    it('monta o favicon pelo domínio', () => {
        expect(faviconUrl('https://app.zendesk.com/x')).toContain('domain=app.zendesk.com');
        expect(faviconUrl('javascript:1')).toBe('');
    });
});

describe('normalizeHomeLinks / groupLinksByCategory', () => {
    const raw = {
        categories: [{ id: 'c1', name: 'Atendimento' }, { id: 'c1', name: 'Repetida' }, { id: 'c2', name: 'Rede' }, { id: 'c3', name: '  ' }],
        links: [
            { id: 'l1', name: 'Zendesk', url: 'zendesk.com', categoryId: 'c1' },
            { id: 'l2', name: 'Mapa', url: 'https://mapa.com', categoryId: 'inexistente' },
            { id: 'l3', name: 'Ruim', url: 'javascript:alert(1)', categoryId: 'c1' },
            { id: 'l4', name: 'Grafana', url: 'https://g.com', categoryId: 'c2', icon: 'lucide:Nope' }
        ]
    };

    it('descarta duplicados, nomes vazios e links com URL insegura', () => {
        const out = normalizeHomeLinks(raw);
        expect(out.categories.map(c => c.id)).toEqual(['c1', 'c2']);
        expect(out.links.map(l => l.id)).toEqual(['l1', 'l2', 'l4']);
        expect(out.links[1].categoryId).toBe('');
        expect(out.links[2].icon).toBe('');
    });

    it('agrupa por categoria e põe os soltos em Outros', () => {
        const s = groupLinksByCategory(raw);
        expect(s.map(x => x.id)).toEqual(['c1', 'c2', UNCATEGORIZED_ID]);
        expect(s[0].links[0].name).toBe('Zendesk');
    });

    it('filtra pela busca e esconde categorias vazias', () => {
        const s = groupLinksByCategory(raw, { query: 'graf' });
        expect(s).toHaveLength(1);
        expect(s[0].links[0].name).toBe('Grafana');
    });

    it('lida com dado vazio ou inválido', () => {
        expect(normalizeHomeLinks(null)).toEqual({ categories: [], links: [] });
        expect(groupLinksByCategory(undefined)).toEqual([]);
    });
});

describe('textos', () => {
    it('limpa e limita o nome', () => {
        expect(cleanLinkName('  Zen\n\tdesk  ')).toBe('Zen desk');
        expect(cleanLinkName('x'.repeat(100))).toHaveLength(40);
    });
    it('primeiro nome', () => {
        expect(firstName('Pedro Souza')).toBe('Pedro');
        expect(firstName('')).toBe('Usuário');
    });
});

describe('ordem dos grupos', () => {
    const cats = [{ id: 'a', name: 'Atendimento' }, { id: 'b', name: 'Base de Conhecimento' }, { id: 'c', name: 'Ferramentas' }];
    const link = (id, categoryId) => ({ id, name: id, url: 'https://x.com', categoryId });

    it('sobe e desce um grupo', () => {
        expect(moveCategory(cats, 'b', -1).map(c => c.id)).toEqual(['b', 'a', 'c']);
        expect(moveCategory(cats, 'b', 1).map(c => c.id)).toEqual(['a', 'c', 'b']);
    });

    it('não muda nas pontas nem com id desconhecido', () => {
        expect(moveCategory(cats, 'a', -1)).toBe(cats);
        expect(moveCategory(cats, 'c', 1)).toBe(cats);
        expect(moveCategory(cats, 'zz', 1)).toBe(cats);
    });

    it('a tela segue a ordem escolhida e "Outros" fica no fim', () => {
        const data = { categories: moveCategory(moveCategory(cats, 'c', -1), 'c', -1), links: [link('l1', 'a'), link('l2', 'b'), link('l3', 'c'), link('l4', '')] };
        expect(groupLinksByCategory(data).map(s => s.id)).toEqual(['c', 'a', 'b', UNCATEGORIZED_ID]);
    });
});
