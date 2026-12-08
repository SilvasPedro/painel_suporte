import { describe, it, expect, vi } from 'vitest';

vi.mock('./firebase', () => ({ db: {} }));
vi.mock('firebase/firestore', () => ({
    collection: vi.fn(), onSnapshot: vi.fn(), doc: vi.fn(), getDocs: vi.fn(), query: vi.fn(),
    limit: vi.fn(), where: vi.fn(), orderBy: vi.fn(), documentId: vi.fn(() => '__name__')
}));

import { buildCollectionKey, getDefaultCollectionLimit } from './dataCache';

describe('buildCollectionKey', () => {
    it('histórico completo (disableLimit) não divide o listener com a versão limitada', () => {
        expect(buildCollectionKey('qa_audits')).toBe('qa_audits');
        expect(buildCollectionKey('qa_audits', { disableLimit: true })).toBe('qa_audits#all');
        expect(buildCollectionKey('qa_audits', { limitCount: 50 })).toBe('qa_audits#limit=50');
    });
    it('consulta escopada mantém a chave com filtro', () => {
        expect(buildCollectionKey('qa_audits', { where: [['colabId', '==', 'a']] })).toBe('qa_audits?[["colabId","==","a"]]');
    });
    it('qa_audits segue com teto padrão de 300 nas demais telas', () => {
        expect(getDefaultCollectionLimit('qa_audits')).toBe(300);
    });
});
