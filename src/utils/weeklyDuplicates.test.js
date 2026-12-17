import { describe, it, expect } from 'vitest';
import { weeklyEvalId, indexEvalsByColab, findConflicts, planWeeklyWrites } from './weeklyDuplicates';

const ana = { id: 'a', name: 'Ana' };
const bia = { id: 'b', name: 'Bia' };
const cris = { id: 'c', name: 'Cris' };

describe('weeklyEvalId', () => {
    it('usa colaborador + data ISO, aceitando DD/MM/AAAA e AAAA-MM-DD', () => {
        expect(weeklyEvalId('a', '07/12/2026')).toBe('a_2026-12-07');
        expect(weeklyEvalId('a', '2026-12-07')).toBe('a_2026-12-07');
        expect(weeklyEvalId('a', '7/12/2026')).toBe('a_2026-12-07');
    });
    it('devolve vazio sem colaborador ou com data inválida', () => {
        expect(weeklyEvalId('', '07/12/2026')).toBe('');
        expect(weeklyEvalId('a', 'ontem')).toBe('');
    });
});

describe('indexEvalsByColab', () => {
    it('agrupa por colaborador e ordena do mais antigo para o mais novo', () => {
        const map = indexEvalsByColab([
            { id: 'x2', colabId: 'a', createdAt: '2026-12-08T10:00:00Z' },
            { id: 'x1', colabId: 'a', createdAt: { seconds: 100 } },
            { id: 'y1', colabId: 'b' },
            { id: 'z', colabId: '' }
        ]);
        expect(map.a.map((e) => e.id)).toEqual(['x1', 'x2']);
        expect(Object.keys(map).sort()).toEqual(['a', 'b']);
    });
});

describe('findConflicts / planWeeklyWrites', () => {
    const existing = [
        { id: 'old-1', colabId: 'a', date: '07/12/2026' },
        { id: 'old-2', colabId: 'a', date: '2026-12-07' }
    ];
    it('acusa só quem já tem avaliação na data', () => {
        const c = findConflicts([ana, bia], existing);
        expect(c).toHaveLength(1);
        expect(c[0].colab.id).toBe('a');
        expect(c[0].existing).toHaveLength(2);
    });
    it('sem nada lançado, cria tudo com ID determinístico', () => {
        const p = planWeeklyWrites([ana, bia], [], '07/12/2026', 'skip');
        expect(p.creates.map((x) => x.id)).toEqual(['a_2026-12-07', 'b_2026-12-07']);
        expect(p.replaces).toEqual([]);
        expect(p.skipped).toEqual([]);
    });
    it('modo pular não regrava quem já tem', () => {
        const p = planWeeklyWrites([ana, cris], existing, '07/12/2026', 'skip');
        expect(p.skipped).toEqual([ana]);
        expect(p.creates.map((x) => x.id)).toEqual(['c_2026-12-07']);
        expect(p.replaces).toEqual([]);
    });
    it('modo substituir regrava o documento mais antigo e mantém o ID dele', () => {
        const p = planWeeklyWrites([ana, cris], existing, '07/12/2026', 'replace');
        expect(p.replaces).toHaveLength(1);
        expect(p.replaces[0].id).toBe('old-1');
        expect(p.skipped).toEqual([]);
        expect(p.creates.map((x) => x.id)).toEqual(['c_2026-12-07']);
    });
});
