import { describe, it, expect } from 'vitest';
import fs from 'fs';
import path from 'path';
import {
    todayIsoSP, defaultProgramDate, effectiveAtMs, isScheduledEffective, resolveDailySchedule, countAllocations,
    formatCountdown, parseDailyScheduleCsv, findCollaboratorByName, buildDailyCsv, diffDailySchedules,
    emptyDailySchedule, dayKeyOfIso, findRoleOfPerson, slimAssignments
} from './dailyScheduleProgram';

const CSV_FILE = path.resolve('extracao_relatorios/escala_diaria_16_12_2026.csv');
const NAMES = [
    'Sarah Almeida', 'Thiago Nathan', 'Victor Silva Alves', 'Danilo dos Santos Amaro', 'Jefferson Ribeiro', 'Luana Angelo',
    'Luiz Guilherme', 'Douglas Ferreira Cruz', 'Eduardo Silva Vieira', 'Ana Beatriz Jesus', 'Gustavo Mistro',
    'Ana Beatriz Pereira', 'Carolini Pontes', 'Heitor Hugo', 'Henri Suzuki', 'Lucas Werner', 'Alejandro Eduardo', 'Pedro Pinze'
];
const people = NAMES.map((name, i) => ({ id: `c${i}`, name, shift: 'Manhã I', role: 'Operador' }));

describe('programação da escala diária', () => {
    it('começa às 00:00 de Brasília do dia programado', () => {
        expect(new Date(effectiveAtMs('2026-12-16')).toISOString()).toBe('2026-12-16T03:00:00.000Z');
        const scheduled = { effectiveDate: '2026-12-16' };
        expect(isScheduledEffective(scheduled, new Date('2026-12-16T02:59:59Z'))).toBe(false);
        expect(isScheduledEffective(scheduled, new Date('2026-12-16T03:00:00Z'))).toBe(true);
        expect(isScheduledEffective(null)).toBe(false);
    });

    it('usa o fuso de Brasília para "hoje" e "amanhã"', () => {
        expect(todayIsoSP(new Date('2026-12-16T02:30:00Z'))).toBe('2026-12-15');
        expect(todayIsoSP(new Date('2026-12-16T03:00:00Z'))).toBe('2026-12-16');
        expect(defaultProgramDate(new Date('2026-12-15T15:00:00Z'))).toBe('2026-12-16');
    });

    it('resolve a escala vigente até a hora e a programada depois', () => {
        const fixed = { assignments: { segunda: { telefonia: [{ id: 'a' }] } } };
        const scheduled = { effectiveDate: '2026-12-16', assignments: { segunda: { telefonia: [{ id: 'b' }] } } };
        const before = resolveDailySchedule({ fixed, scheduled, now: new Date('2026-12-16T02:59:00Z') });
        expect(before.source).toBe('fixed');
        expect(before.assignments.segunda.telefonia[0].id).toBe('a');
        expect(before.pending).toBe(scheduled);
        const after = resolveDailySchedule({ fixed, scheduled, now: new Date('2026-12-16T03:00:00Z') });
        expect(after.source).toBe('scheduled');
        expect(after.assignments.segunda.telefonia[0].id).toBe('b');
        expect(after.promoted).toBe(true);
        expect(after.pending).toBeNull();
    });

    it('sem programação, vale sempre a escala vigente', () => {
        const fixed = { assignments: { terca: {} } };
        expect(resolveDailySchedule({ fixed, scheduled: null }).assignments).toBe(fixed.assignments);
        expect(resolveDailySchedule({ fixed: null, scheduled: null }).assignments).toEqual({});
        expect(resolveDailySchedule({ fixed, scheduled: { effectiveDate: '2026-12-16' } }).source).toBe('fixed');
    });

    it('formata a contagem regressiva', () => {
        expect(formatCountdown(0)).toBe('já começou');
        expect(formatCountdown(30 * 1000)).toBe('menos de 1 minuto');
        expect(formatCountdown(45 * 60000)).toBe('45min');
        expect(formatCountdown(9.5 * 3600000)).toBe('9h 30min');
        expect(formatCountdown(26 * 3600000)).toBe('1 dia e 2h');
        expect(formatCountdown(48 * 3600000)).toBe('2 dias');
    });

    it('acha o dia da semana e o posto de uma pessoa', () => {
        expect(dayKeyOfIso('2026-12-16')).toBe('quarta');
        expect(dayKeyOfIso('2026-12-20')).toBeNull();
        const schedule = { quarta: { telefonia: [], huggy: [{ id: 'x' }], apoio: [] } };
        expect(findRoleOfPerson(schedule, 'quarta', ['y', 'x'])).toBe('huggy');
        expect(findRoleOfPerson(schedule, 'quinta', 'x')).toBeNull();
    });
});

describe('importação do CSV da escala diária', () => {
    it('lê o CSV da escala de 16/12 e liga cada nome ao colaborador', () => {
        const text = fs.readFileSync(CSV_FILE, 'utf8');
        const r = parseDailyScheduleCsv(text, people);
        expect(r.errors).toEqual([]);
        expect(r.total).toBe(102);
        expect(r.duplicates).toEqual([]);
        expect(countAllocations(r.schedule)).toBe(102);
        // "Eduardo Silva Veira" (arquivo) não tem colaborador igual: nada de fantasma na escala
        expect(r.unmatched.map((u) => u.name)).toEqual(['Eduardo Silva Veira']);
        expect(r.unmatched[0].count).toBe(6);
        expect(r.schedule.segunda.telefonia.map((c) => c.name)).toEqual([
            'Sarah Almeida', 'Thiago Nathan', 'Victor Silva Alves', 'Danilo dos Santos Amaro',
            'Jefferson Ribeiro', 'Luana Angelo', 'Luiz Guilherme', 'Douglas Ferreira Cruz'
        ]);
        expect(r.schedule.sabado.apoio.map((c) => c.name)).toEqual(['Lucas Werner', 'Alejandro Eduardo', 'Pedro Pinze']);
        expect(r.schedule.terca.huggy.map((c) => c.id)).toContain('c0');
    });

    it('com o nome cadastrado igual ao do arquivo, entram as 108 alocações', () => {
        const text = fs.readFileSync(CSV_FILE, 'utf8');
        const withTypo = people.map((p) => (p.name === 'Eduardo Silva Vieira' ? { ...p, name: 'Eduardo Silva Veira' } : p));
        const r = parseDailyScheduleCsv(text, withTypo);
        expect(r.unmatched).toEqual([]);
        expect(r.total).toBe(108);
    });

    it('liga por semelhança só quando há um candidato e avisa', () => {
        expect(findCollaboratorByName('Eduardo Silva', people).fuzzy).toBe(true);
        expect(findCollaboratorByName('Ana Beatriz', people).colab).toBeNull(); // duas Anas Beatriz
        expect(findCollaboratorByName('SARAH ALMEIDA', people)).toMatchObject({ fuzzy: false, colab: { id: 'c0' } });
        expect(findCollaboratorByName('Fulano de Tal', people).colab).toBeNull();
    });

    it('aceita o formato em matriz (uma coluna por dia)', () => {
        const text = 'Colaborador;Segunda;Terça;Sábado\r\nSarah Almeida;Telefonia;Huggy;\r\nPedro Pinze;Apoio;;Chat';
        const r = parseDailyScheduleCsv(text, people);
        expect(r.total).toBe(4);
        expect(r.schedule.segunda.telefonia[0].name).toBe('Sarah Almeida');
        expect(r.schedule.terca.huggy[0].name).toBe('Sarah Almeida');
        expect(r.schedule.sabado.huggy[0].name).toBe('Pedro Pinze');
    });

    it('recusa arquivo sem colunas conhecidas e repetição no mesmo dia', () => {
        expect(parseDailyScheduleCsv('a;b\r\n1;2', people).errors).toHaveLength(1);
        expect(parseDailyScheduleCsv('', people).errors).toHaveLength(1);
        const dup = parseDailyScheduleCsv('Dia;Canal;Colaborador;Turno\r\nSegunda;Telefonia;Sarah Almeida;Manhã I\r\nSegunda;Huggy;Sarah Almeida;Manhã I', people);
        expect(dup.total).toBe(1);
        expect(dup.duplicates).toEqual(['Sarah Almeida (Segunda)']);
    });

    it('exporta e relê a mesma escala', () => {
        const text = fs.readFileSync(CSV_FILE, 'utf8');
        const first = parseDailyScheduleCsv(text, people);
        const again = parseDailyScheduleCsv(buildDailyCsv(first.schedule), people);
        expect(again.schedule).toEqual(first.schedule);
    });

    it('grava só id, nome, turno e função (sem foto)', () => {
        const slim = slimAssignments({ segunda: { telefonia: [{ id: '1', name: 'A', photoURL: 'x'.repeat(10) }] } });
        expect(slim.segunda.telefonia[0]).toEqual({ id: '1', name: 'A', shift: 'Abertura', role: 'Colaborador' });
    });
});

describe('comparação entre escalas', () => {
    it('lista quem muda de posto por dia', () => {
        const a = emptyDailySchedule();
        const b = emptyDailySchedule();
        a.segunda.telefonia.push({ id: '1', name: 'Ana' }, { id: '2', name: 'Bia' });
        b.segunda.huggy.push({ id: '1', name: 'Ana' });
        b.segunda.telefonia.push({ id: '2', name: 'Bia' }, { id: '3', name: 'Caio' });
        const d = diffDailySchedules(a, b);
        expect(d.people).toBe(2);
        expect(d.added).toBe(1);
        expect(d.removed).toBe(0);
        expect(d.changes[0]).toEqual({ id: '1', name: 'Ana', days: [{ day: 'segunda', from: 'telefonia', to: 'huggy' }] });
        expect(diffDailySchedules(a, a).people).toBe(0);
    });
});
