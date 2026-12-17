import { describe, it, expect } from 'vitest';
import {
    draftKey, isDraftDirty, saveDraft, loadDraft, clearDraft, clearAllDrafts, pruneExpiredDrafts,
    DRAFT_TTL_MS, DRAFT_MAX_CHARS, formatDraftTime
} from './draftStorage';

const makeStore = () => {
    const m = new Map();
    return {
        get length() { return m.size; },
        key: (i) => [...m.keys()][i] ?? null,
        getItem: (k) => (m.has(k) ? m.get(k) : null),
        setItem: (k, v) => { m.set(k, String(v)); },
        removeItem: (k) => { m.delete(k); },
        _m: m
    };
};

describe('draftKey', () => {
    it('separa por usuário, formulário e escopo', () => {
        expect(draftKey('u1', 'feedback', 'c9')).not.toBe(draftKey('u2', 'feedback', 'c9'));
        expect(draftKey('u1', 'feedback', 'c9')).not.toBe(draftKey('u1', 'feedback', 'c8'));
        expect(draftKey('u1', 'feedback')).toContain('u1:feedback');
    });
    it('sem usuário ou formulário não há chave (nada é guardado)', () => {
        expect(draftKey('', 'feedback')).toBe('');
        expect(draftKey('u1', '')).toBe('');
    });
});

describe('isDraftDirty', () => {
    it('ignora a ordem das chaves e detecta mudança', () => {
        expect(isDraftDirty({ a: 1, b: { x: 1, y: 2 } }, { b: { y: 2, x: 1 }, a: 1 })).toBe(false);
        expect(isDraftDirty({ a: 1 }, { a: 2 })).toBe(true);
        expect(isDraftDirty({ t: ['a'] }, { t: [] })).toBe(true);
    });
});

describe('salvar e ler rascunho', () => {
    it('grava e devolve os valores com a data', () => {
        const s = makeStore(); const k = draftKey('u1', 'f');
        expect(saveDraft(k, { texto: 'olá' }, s, 1000)).toBe(true);
        expect(loadDraft(k, s, 2000)).toEqual({ values: { texto: 'olá' }, savedAt: 1000 });
    });
    it('rascunho vencido é apagado', () => {
        const s = makeStore(); const k = draftKey('u1', 'f');
        saveDraft(k, { a: 1 }, s, 0);
        expect(loadDraft(k, s, DRAFT_TTL_MS + 1)).toBeNull();
        expect(s.getItem(k)).toBeNull();
    });
    it('conteúdo corrompido é apagado sem quebrar', () => {
        const s = makeStore(); const k = draftKey('u1', 'f');
        s.setItem(k, '{nao é json');
        expect(loadDraft(k, s)).toBeNull();
        expect(s.getItem(k)).toBeNull();
        s.setItem(k, JSON.stringify({ v: 9, savedAt: Date.now(), values: {} }));
        expect(loadDraft(k, s)).toBeNull();
    });
    it('não grava rascunho grande demais nem sem chave', () => {
        const s = makeStore();
        expect(saveDraft(draftKey('u1', 'f'), { t: 'x'.repeat(DRAFT_MAX_CHARS) }, s)).toBe(false);
        expect(saveDraft('', { a: 1 }, s)).toBe(false);
        expect(s.length).toBe(0);
    });
    it('storage cheio ou indisponível não lança erro', () => {
        const cheio = { ...makeStore(), setItem: () => { throw new Error('quota'); } };
        expect(saveDraft('k', { a: 1 }, cheio)).toBe(false);
        expect(loadDraft('k', null)).toBeNull();
        expect(() => clearDraft('k', null)).not.toThrow();
    });
    it('o rascunho de um usuário não aparece para outro', () => {
        const s = makeStore();
        saveDraft(draftKey('ana', 'feedback', 'c1'), { t: 'segredo' }, s);
        expect(loadDraft(draftKey('bia', 'feedback', 'c1'), s)).toBeNull();
    });
});

describe('limpeza', () => {
    it('clearAllDrafts apaga só os rascunhos do Hubdesk', () => {
        const s = makeStore();
        saveDraft(draftKey('u1', 'a'), { x: 1 }, s);
        saveDraft(draftKey('u2', 'b', 's'), { x: 1 }, s);
        s.setItem('outra-chave', 'fica');
        clearAllDrafts(s);
        expect(s.length).toBe(1);
        expect(s.getItem('outra-chave')).toBe('fica');
    });
    it('pruneExpiredDrafts remove vencidos e mantém os recentes', () => {
        const s = makeStore();
        saveDraft(draftKey('u1', 'velho'), { x: 1 }, s, 0);
        saveDraft(draftKey('u1', 'novo'), { x: 1 }, s, DRAFT_TTL_MS);
        pruneExpiredDrafts(s, DRAFT_TTL_MS + 10);
        expect(s.length).toBe(1);
        expect(loadDraft(draftKey('u1', 'novo'), s, DRAFT_TTL_MS + 10)).not.toBeNull();
    });
});

describe('formatDraftTime', () => {
    it('mostra dia/mês e hora', () => {
        expect(formatDraftTime(new Date(2026, 11, 17, 9, 5).getTime())).toBe('17/12 09:05');
        expect(formatDraftTime(NaN)).toBe('');
    });
});
