import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderToString } from 'react-dom/server';

const authState = { currentUser: null };
vi.mock('../../context/AuthContext', () => ({ useAuth: () => authState }));
vi.mock('../../services/firebase', () => ({ auth: {}, db: {} }));
vi.mock('../../services/dataCache', () => ({ subscribeSharedCollection: () => () => {}, getCachedCollection: () => [] }));

vi.mock('../../services/rbac', () => ({
    resolveAccessLevel: (u) => u?.accessLevel || 'colaborador',
    isViewerOnly: (u) => u?.accessLevel === 'qualidade',
    getRoleLabel: (r) => r || 'Operacional'
}));

import ScheduleChat from './ScheduleChat';
import MyScale5x2Modal from '../dashboard/MyScale5x2Modal';
import { buildCycleDates, CYCLE_START } from '../../utils/schedule5x2Cycle';

beforeEach(() => { authState.currentUser = null; });

describe('ScheduleChat', () => {
    it('não aparece sem login nem para inativos', () => {
        expect(renderToString(<ScheduleChat />)).toBe('');
        authState.currentUser = { uid: 'u1', isInactive: true };
        expect(renderToString(<ScheduleChat />)).toBe('');
    });

    it('usuário ativo recebe a janela (fechada) com campo de mensagem e botão Enviar', () => {
        authState.currentUser = { uid: 'u1', name: 'Ana', role: 'Operacional' };
        const html = renderToString(<ScheduleChat />);
        expect(html).toContain('Chat de dúvidas da Escala 5x2');
        expect(html).toContain('aria-hidden="true"');
        expect(html).toContain('Anexar print ou PDF');
        expect(html).toContain('Enviar');
    });

    it('perfil Qualidade só lê', () => {
        authState.currentUser = { uid: 'q1', name: 'Quali', accessLevel: 'qualidade' };
        const html = renderToString(<ScheduleChat />);
        expect(html).toContain('somente de leitura');
        expect(html).not.toContain('Anexar print ou PDF');
    });
});

describe('MyScale5x2Modal', () => {
    const cycle = { startDate: CYCLE_START, endDate: '2027-02-28', dayCount: 75 };
    const days = 'TTTTF'.padEnd(75, 'T');

    it('mostra turno, almoço e só as semanas 1 a 3', () => {
        const html = renderToString(
            <MyScale5x2Modal isOpen onClose={() => {}} cycle={cycle} todayIso="2026-12-16" userName="Ana"
                assignment={{ days, shift: 'Abertura', hours: '08:00–16:12', lunch: '12:30–13:30', group: 'G3' }} />
        );
        expect(html).toContain('Minha escala 5x2');
        expect(html).toContain('Abertura');
        expect(html).toContain('12:30–13:30');
        expect(html).toContain('28/12');
        expect(html).not.toContain('22/02');
        expect(html).toContain('Próximas folgas');
        expect(buildCycleDates()).toHaveLength(75);
    });

    it('informa a semana atual do ciclo de 3 semanas e quando ele recomeça', () => {
        const html = renderToString(
            <MyScale5x2Modal isOpen onClose={() => {}} cycle={cycle} todayIso="2026-12-23" userName="Ana" assignment={{ days, shift: 'Abertura' }} />
        ).replace(/<!-- -->/g, '');
        expect(html).toContain('Semana 2 de 3');
        expect(html).toContain('recomeça na Semana 1 em 04/01');
        expect(html).toContain('ATUAL');
    });

    it('depois que o ciclo recomeça, mostra as datas do novo ciclo', () => {
        const html = renderToString(
            <MyScale5x2Modal isOpen onClose={() => {}} cycle={cycle} todayIso="2027-01-12" userName="Ana" assignment={{ days, shift: 'Abertura' }} />
        ).replace(/<!-- -->/g, '');
        expect(html).toContain('Semana 2 de 3');
        expect(html).toContain('04/01 a 24/01');
        expect(html).not.toContain('28/12');
    });

    it('mostra segunda 14/12 e terça 15/12 na primeira semana', () => {
        const html = renderToString(
            <MyScale5x2Modal isOpen onClose={() => {}} cycle={cycle} todayIso="2026-12-16" userName="Ana" assignment={{ days, shift: 'Abertura' }}
                legacyDays={{ '2026-12-14': 'F', '2026-12-15': 'T' }} />
        ).replace(/<!-- -->/g, '');
        expect(html).toContain('Segunda, 14/12/2026: Folga');
        expect(html).toContain('Terça, 15/12/2026: Trabalha');
    });

    it('sem escala lançada avisa e aponta o chat', () => {
        const html = renderToString(<MyScale5x2Modal isOpen onClose={() => {}} cycle={null} assignment={null} todayIso="2026-12-10" />);
        expect(html).toContain('ainda não foi lançada');
    });
});
