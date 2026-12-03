import { describe, it, expect } from 'vitest';
import {
    cleanSectionTitle, normalizeLayout, buildDraft, applyMenuLayout, draftToLayout, isCustomLayout,
    moveSection, moveItem, moveItemToSection, renameSection, findSectionOfItem, pinDraft,
    getCollapsedMenusStorageKey, normalizeCollapsedMenus, readCollapsedMenus, saveCollapsedMenus, isMenuExpanded
} from './menuLayout';

const DEFAULTS = [
    { id: 'a', title: 'Alfa', icon: 'IA', items: [{ id: 'a1', label: 'A1' }, { id: 'a2', label: 'A2' }] },
    { id: 'b', title: 'Beta', icon: 'IB', items: [{ id: 'b1', label: 'B1' }] },
    { id: 'c', title: 'Gama', icon: 'IC', items: [{ id: 'c1', label: 'C1' }, { id: 'c2', label: 'C2' }] }
];
const ids = (menus) => menus.map(m => `${m.id}:${m.items.map(i => i.id).join(',')}`);

describe('cleanSectionTitle / normalizeLayout', () => {
    it('limpa espaços, caracteres de controle e limita o tamanho', () => {
        expect(cleanSectionTitle('  Minha\n  seção\t ')).toBe('Minha seção');
        expect(cleanSectionTitle('x'.repeat(100))).toHaveLength(28);
        expect(cleanSectionTitle(null)).toBe('');
    });

    it('aceita texto JSON e descarta lixo', () => {
        expect(normalizeLayout('{"order":["a"],"titles":{"a":"Novo"}}')).toEqual({ order: ['a'], titles: { a: 'Novo' }, items: {} });
        expect(normalizeLayout('não é json')).toEqual({ order: [], titles: {}, items: {} });
        expect(normalizeLayout(null)).toEqual({ order: [], titles: {}, items: {} });
        expect(normalizeLayout({ order: 'x', titles: [], items: { a: [1, 'a1', ''] } })).toEqual({ order: [], titles: {}, items: { a: ['a1'] } });
    });
});

describe('applyMenuLayout', () => {
    it('sem personalização devolve o menu padrão', () => {
        expect(ids(applyMenuLayout(DEFAULTS, null))).toEqual(['a:a1,a2', 'b:b1', 'c:c1,c2']);
    });

    it('aplica ordem das seções, nomes e posição dos itens, mantendo ícones e rótulos', () => {
        const layout = { order: ['c', 'a', 'b'], titles: { a: 'Minhas telas' }, items: { c: ['c2', 'c1'], a: ['a2', 'b1', 'a1'] } };
        const menus = applyMenuLayout(DEFAULTS, layout);
        expect(ids(menus)).toEqual(['c:c2,c1', 'a:a2,b1,a1', 'b:']);
        expect(menus[1]).toMatchObject({ title: 'Minhas telas', icon: 'IA' });
        expect(menus[1].items[1]).toMatchObject({ id: 'b1', label: 'B1' });
        expect(menus[0].title).toBe('Gama');
    });

    it('ignora seções e itens que não existem mais e não duplica itens', () => {
        const layout = { order: ['zzz', 'b'], items: { b: ['b1', 'fantasma', 'a1'], a: ['a1', 'a2'] } };
        const menus = applyMenuLayout(DEFAULTS, layout);
        expect(ids(menus)).toEqual(['b:b1,a1', 'a:a2', 'c:c1,c2']);
    });

    it('telas novas (sem posição salva) aparecem na seção padrão delas', () => {
        const withNew = DEFAULTS.map(s => (s.id === 'b' ? { ...s, items: [...s.items, { id: 'b2', label: 'B2' }] } : s));
        const menus = applyMenuLayout(withNew, { order: ['a', 'b', 'c'], items: { b: ['b1'] } });
        expect(ids(menus)).toContain('b:b1,b2');
    });

    it('título vazio volta ao nome padrão', () => {
        expect(applyMenuLayout(DEFAULTS, { titles: { a: '   ' } })[0].title).toBe('Alfa');
    });
});

describe('edição do rascunho', () => {
    const draft = () => buildDraft(DEFAULTS, null);

    it('moveSection sobe e desce, sem sair dos limites', () => {
        expect(moveSection(draft(), 'b', -1).map(s => s.id)).toEqual(['b', 'a', 'c']);
        expect(moveSection(draft(), 'c', 1).map(s => s.id)).toEqual(['a', 'b', 'c']);
        expect(moveSection(draft(), 'a', -1).map(s => s.id)).toEqual(['a', 'b', 'c']);
    });

    it('moveItem troca de lugar dentro da seção e respeita as pontas', () => {
        expect(moveItem(draft(), 'a2', -1)[0].items).toEqual(['a2', 'a1']);
        expect(moveItem(draft(), 'a2', 1)[0].items).toEqual(['a1', 'a2']);
    });

    it('moveItem pula itens invisíveis para a seta ter efeito', () => {
        const d = [{ id: 'x', title: 'X', items: ['i1', 'oculto', 'i2'] }];
        expect(moveItem(d, 'i2', -1, id => id !== 'oculto')[0].items).toEqual(['i2', 'oculto', 'i1']);
        expect(moveItem(d, 'i1', -1, id => id !== 'oculto')[0].items).toEqual(['i1', 'oculto', 'i2']);
    });

    it('moveItemToSection leva o item para o fim de outra seção', () => {
        const moved = moveItemToSection(draft(), 'a1', 'c');
        expect(moved.map(s => s.items.join(','))).toEqual(['a2', 'b1', 'c1,c2,a1']);
        expect(moveItemToSection(draft(), 'a1', 'inexistente')).toEqual(draft());
    });

    it('renameSection limita o tamanho', () => {
        expect(renameSection(draft(), 'a', 'Novo nome')[0].title).toBe('Novo nome');
        expect(renameSection(draft(), 'a', 'y'.repeat(50))[0].title).toHaveLength(28);
    });

    it('draftToLayout grava um resultado que reproduz exatamente o rascunho', () => {
        let d = moveSection(draft(), 'c', -1);
        d = moveItemToSection(d, 'a1', 'b');
        d = renameSection(d, 'b', 'Favoritos');
        const layout = draftToLayout(d);
        expect(buildDraft(DEFAULTS, layout)).toEqual(d);
        expect(JSON.parse(JSON.stringify(layout))).toEqual(layout); // pode ser gravado como JSON
    });
});

describe('isCustomLayout / findSectionOfItem', () => {
    it('detecta quando há personalização', () => {
        expect(isCustomLayout(DEFAULTS, null)).toBe(false);
        expect(isCustomLayout(DEFAULTS, draftToLayout(buildDraft(DEFAULTS, null)))).toBe(false);
        expect(isCustomLayout(DEFAULTS, { titles: { a: 'Outro' } })).toBe(true);
    });

    it('encontra a seção atual de um item', () => {
        const menus = applyMenuLayout(DEFAULTS, { items: { c: ['a1', 'c1', 'c2'] } });
        expect(findSectionOfItem(menus, 'a1')).toBe('c');
        expect(findSectionOfItem(menus, 'nao-existe')).toBeNull();
    });
});

describe('Central de Links fixada no topo de Meu Espaço', () => {
    const WITH_HOME = [
        { id: 'individual', title: 'Meu Espaço', icon: 'II', items: [{ id: 'home', label: 'Central de Links' }, { id: 'mine', label: 'Meu' }] },
        ...DEFAULTS
    ];

    it('o padrão já começa por Meu Espaço com a Central de Links', () => {
        expect(ids(applyMenuLayout(WITH_HOME, null))[0]).toBe('individual:home,mine');
    });

    it('personalização salva não tira Meu Espaço do topo', () => {
        const menus = applyMenuLayout(WITH_HOME, { order: ['c', 'b', 'a', 'individual'] });
        expect(menus.map(m => m.id)).toEqual(['individual', 'c', 'b', 'a']);
    });

    it('a Central de Links volta ao primeiro lugar mesmo se salva em outra seção ou posição', () => {
        const menus = applyMenuLayout(WITH_HOME, { items: { a: ['home', 'a1', 'a2'], individual: ['mine'] } });
        expect(ids(menus)[0]).toBe('individual:home,mine');
        expect(menus.find(m => m.id === 'a').items.map(i => i.id)).toEqual(['a1', 'a2']);
    });

    it('layout antigo com a seção Início (removida) não quebra e mantém a Central de Links no topo', () => {
        const menus = applyMenuLayout(WITH_HOME, { order: ['inicio', 'a'], items: { inicio: ['home'] } });
        expect(ids(menus)[0]).toBe('individual:home,mine');
    });

    it('as ações de mover não deslocam a Central de Links', () => {
        const d = buildDraft(WITH_HOME, null);
        expect(moveSection(d, 'a', -1).map(s => s.id)[0]).toBe('individual');
        expect(moveSection(d, 'individual', 1).map(s => s.id)[0]).toBe('individual');
        expect(moveItemToSection(d, 'home', 'b')[0].items).toEqual(['home', 'mine']);
        expect(moveItem(d, 'mine', -1)[0].items).toEqual(['home', 'mine']);
    });

    it('não faz nada quando o menu não tem a Central de Links', () => {
        const d = buildDraft(DEFAULTS, null);
        expect(pinDraft(d)).toEqual(d);
    });
});

describe('seções recolhidas (localStorage)', () => {
    const fakeStorage = () => {
        const store = {};
        return {
            store,
            getItem: (k) => (k in store ? store[k] : null),
            setItem: (k, v) => { store[k] = String(v); },
            removeItem: (k) => { delete store[k]; }
        };
    };

    it('por padrão tudo (inclusive a Home) fica expandido', () => {
        const collapsed = readCollapsedMenus('u1', fakeStorage());
        expect(collapsed).toEqual({});
        expect(isMenuExpanded(collapsed, 'inicio')).toBe(true);
        expect(isMenuExpanded(collapsed, 'qualquer')).toBe(true);
    });

    it('guarda e relê só as seções recolhidas, por usuário', () => {
        const st = fakeStorage();
        saveCollapsedMenus('u1', { gestao: true, escalas: true, equipe: false }, st);
        expect(readCollapsedMenus('u1', st)).toEqual({ gestao: true, escalas: true });
        expect(readCollapsedMenus('u2', st)).toEqual({});
        expect(isMenuExpanded(readCollapsedMenus('u1', st), 'gestao')).toBe(false);
        expect(isMenuExpanded(readCollapsedMenus('u1', st), 'inicio')).toBe(true);
    });

    it('limpa a chave quando nada está recolhido', () => {
        const st = fakeStorage();
        saveCollapsedMenus('u1', { gestao: true }, st);
        saveCollapsedMenus('u1', {}, st);
        expect(getCollapsedMenusStorageKey('u1') in st.store).toBe(false);
    });

    it('ignora dado inválido ou armazenamento quebrado', () => {
        expect(normalizeCollapsedMenus('{nao json')).toEqual({});
        expect(normalizeCollapsedMenus([1, 'a', null, 'b'])).toEqual({ a: true, b: true });
        const broken = { getItem: () => { throw new Error('x'); }, setItem: () => { throw new Error('x'); }, removeItem: () => {} };
        expect(readCollapsedMenus('u1', broken)).toEqual({});
        expect(() => saveCollapsedMenus('u1', { a: true }, broken)).not.toThrow();
    });
});
