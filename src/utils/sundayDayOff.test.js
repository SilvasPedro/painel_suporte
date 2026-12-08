import { describe, it, expect } from 'vitest';
import { sundaysOfMonth, deriveSundayDayOffs, mergeAutoDayOffs, nextAutoSundayOff } from './sundayDayOff';

const colabs = [{ id: 'a', name: 'Ana' }, { id: 'b', name: 'Bia' }, { id: 'c', name: 'Caio' }];

describe('sundaysOfMonth', () => {
    it('lista os domingos de dezembro de 2026', () => {
        expect(sundaysOfMonth(2026, 11)).toEqual(['2026-12-06', '2026-12-13', '2026-12-20', '2026-12-27']);
    });
});

describe('deriveSundayDayOffs', () => {
    it('quem não está no plantão do domingo folga nele', () => {
        const result = deriveSundayDayOffs({
            year: 2026, month: 11, collaborators: colabs,
            sundayAssignments: { '2026-12-13': [{ id: 'a' }], '2026-12-20': [{ id: 'b' }, { id: 'c' }] }
        });
        expect(result['2026-12-13'].map((c) => c.id)).toEqual(['b', 'c']);
        expect(result['2026-12-20'].map((c) => c.id)).toEqual(['a']);
        expect(result['2026-12-13'].every((c) => c.auto === true)).toBe(true);
    });
    it('domingo sem plantão montado não gera folga automática', () => {
        expect(deriveSundayDayOffs({ year: 2026, month: 11, collaborators: colabs, sundayAssignments: { '2026-12-06': [] } })).toEqual({});
        expect(deriveSundayDayOffs({ year: 2026, month: 11, collaborators: colabs })).toEqual({});
    });
    it('ignora plantão em data que não é domingo do mês', () => {
        expect(deriveSundayDayOffs({ year: 2026, month: 11, collaborators: colabs, sundayAssignments: { '2026-12-14': [{ id: 'a' }] } })).toEqual({});
    });
});

describe('mergeAutoDayOffs', () => {
    it('mantém a folga lançada e não duplica a automática', () => {
        const manual = { '2026-12-13': [{ id: 'b', name: 'Bia' }], '2026-12-15': [{ id: 'a' }] };
        const auto = { '2026-12-13': [{ id: 'b', auto: true }, { id: 'c', auto: true }] };
        const merged = mergeAutoDayOffs(manual, auto);
        expect(merged['2026-12-13']).toEqual([{ id: 'b', name: 'Bia' }, { id: 'c', auto: true }]);
        expect(merged['2026-12-15']).toEqual([{ id: 'a' }]);
        expect(manual['2026-12-13']).toHaveLength(1);
    });
});

describe('nextAutoSundayOff', () => {
    const isMe = (c) => c.id === 'me';
    const assignments = {
        '2026-12-06': [{ id: 'x' }],
        '2026-12-13': [{ id: 'x' }, { id: 'y' }],
        '2026-12-20': [{ id: 'me' }],
        '2026-12-27': []
    };
    it('devolve o primeiro domingo futuro com plantão montado em que a pessoa não está', () => {
        expect(nextAutoSundayOff({ sundayAssignments: assignments, isMe, today: new Date(2026, 11, 8) })).toBe('2026-12-13');
    });
    it('conta o próprio dia de hoje e pula domingos em que a pessoa está escalada', () => {
        expect(nextAutoSundayOff({ sundayAssignments: assignments, isMe, today: new Date(2026, 11, 13) })).toBe('2026-12-13');
        expect(nextAutoSundayOff({ sundayAssignments: assignments, isMe, today: new Date(2026, 11, 14) })).toBeNull();
    });
    it('ignora datas que não são domingo', () => {
        expect(nextAutoSundayOff({ sundayAssignments: { '2026-12-14': [{ id: 'x' }] }, isMe, today: new Date(2026, 11, 8) })).toBeNull();
    });
});
