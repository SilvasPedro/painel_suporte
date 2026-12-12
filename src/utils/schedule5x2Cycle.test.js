import { describe, it, expect } from 'vitest';
import fs from 'fs';
import path from 'path';
import {
    CYCLE_START, CYCLE_DAYS, CYCLE_WEEKS, buildCycleDates, groupWeeks, cycleWeekOf, normalizeName,
    parseCycleCsv, matchCollaborators, buildCycleDoc, getCycleDayStatus, countDays, weeksOutOfPattern, brToIso, weekRestCount, classifyRest, toggleDayCode,
    isCycleActive, findCycleAssignment, upcomingRestDays, personWeeks, buildRotationTemplateCsv, dropAssignmentsFrom, visibleDayCount, rotationWeekOf, deriveCycleDayOffs
} from './schedule5x2Cycle';

const CSV_FILE = path.resolve('extracao_relatorios/escala_5x2_ciclo_11_semanas.csv');

describe('ciclo 5x2 de 11 semanas', () => {
    it('tem 75 dias de 16/12/2026 a 28/02/2027 em 11 semanas', () => {
        const dates = buildCycleDates();
        expect(dates).toHaveLength(CYCLE_DAYS);
        expect(dates[0]).toBe(CYCLE_START);
        expect(dates[74]).toBe('2027-02-28');
        const weeks = groupWeeks(dates);
        expect(weeks).toHaveLength(CYCLE_WEEKS);
        expect(weeks[0].dates).toHaveLength(5);
        expect(weeks.slice(1).every((w) => w.dates.length === 7)).toBe(true);
        expect(weeks[1].label).toBe('Semana 2 · 21/12 a 27/12');
    });

    it('cycleWeekOf devolve a semana da data', () => {
        expect(cycleWeekOf('2026-12-16')).toBe(1);
        expect(cycleWeekOf('2026-12-21')).toBe(2);
        expect(cycleWeekOf('2027-02-28')).toBe(11);
        expect(cycleWeekOf('2027-03-01')).toBe(0);
    });

    it('normalizeName ignora acento e caixa', () => {
        expect(normalizeName('Luana Ângelo')).toBe(normalizeName(' luana  angelo '));
    });

    it('brToIso valida a data', () => {
        expect(brToIso('16/12/2026')).toBe('2026-12-16');
        expect(brToIso('31/02/2027')).toBeNull();
        expect(brToIso('abc')).toBeNull();
    });

    it('parseCycleCsv lê matriz, aceita ; e aponta valores inválidos', () => {
        const ok = parseCycleCsv('Colaborador;Turno;16/12/2026;17/12/2026;18/12/2026\r\nAna;Abertura;Trabalha;Folga;Feriado');
        expect(ok.errors).toEqual([]);
        expect(ok.rows[0]).toMatchObject({ name: 'Ana', shift: 'Abertura', days: 'TFH' });
        const bad = parseCycleCsv('Colaborador;16/12/2026;18/12/2026\nAna;Trabalha;Folga');
        expect(bad.errors.some((e) => e.includes('consecutivas'))).toBe(true);
        const bad2 = parseCycleCsv('Colaborador;16/12/2026\nAna;Talvez');
        expect(bad2.errors.some((e) => e.includes('inválido'))).toBe(true);
    });

    it('matchCollaborators cruza por nome sem acento e lista sobras', () => {
        const rows = [{ name: 'Luana Angelo', days: 'T' }, { name: 'Fulano', days: 'T' }];
        const collabs = [{ id: 'a', name: 'Luana Ângelo' }, { id: 'b', name: 'Beltrano' }];
        const r = matchCollaborators(rows, collabs);
        expect(r.matched.map((m) => m.id)).toEqual(['a']);
        expect(r.unmatched.map((u) => u.name)).toEqual(['Fulano']);
        expect(r.idle.map((c) => c.id)).toEqual(['b']);
    });

    it('getCycleDayStatus lê a matriz pela data', () => {
        const dates = buildCycleDates('2026-12-16', 3);
        const doc = buildCycleDoc(dates, [{ id: 'a', row: { name: 'Ana', days: 'TFH' } }]);
        expect(getCycleDayStatus(doc, 'a', '2026-12-17')).toBe('F');
        expect(getCycleDayStatus(doc, 'a', '2026-12-18')).toBe('H');
        expect(getCycleDayStatus(doc, 'a', '2026-12-19')).toBeNull();
        expect(getCycleDayStatus(doc, 'x', '2026-12-17')).toBeNull();
    });

    it('buildCycleDoc ignora matriz de tamanho errado', () => {
        const doc = buildCycleDoc(buildCycleDates('2026-12-16', 3), [{ id: 'a', row: { name: 'Ana', days: 'TF' } }]);
        expect(doc.assignments).toEqual({});
    });

    it('weekRestCount e classifyRest classificam a semana pelos descansos', () => {
        const weeks = groupWeeks(buildCycleDates());
        const days = 'TFFTT' + 'TTTTTFH' + 'F'.repeat(7) + 'T'.repeat(56);
        expect(weekRestCount(days, weeks[0])).toBe(2);
        expect(weekRestCount(days, weeks[1])).toBe(2);
        expect(weekRestCount(days, weeks[2])).toBe(7);
        expect([0, 1, 2, 3].map(classifyRest)).toEqual(['zero', 'one', 'two', 'many']);
    });

    it('toggleDayCode alterna T e F e preserva feriado', () => {
        expect(toggleDayCode('TFH', 0)).toBe('FFH');
        expect(toggleDayCode('TFH', 1)).toBe('TTH');
        expect(toggleDayCode('TFH', 2)).toBe('TFH');
    });

    it('countDays conta trabalho, folga e feriado', () => {
        expect(countDays('TTFFH')).toEqual({ work: 2, off: 2, holiday: 1 });
    });

    // O CSV é dado pessoal e fica só na máquina local (fora do git): sem ele, o teste é pulado
    it.skipIf(!fs.existsSync(CSV_FILE))('CSV exportado da aba Início 16-12 está consistente', () => {
        const parsed = parseCycleCsv(fs.readFileSync(CSV_FILE, 'utf8'));
        expect(parsed.errors).toEqual([]);
        expect(parsed.rows).toHaveLength(20);
        expect(parsed.dates).toEqual(buildCycleDates());
        const danilo = parsed.rows.find((r) => r.name === 'Danilo dos Santos Amaro');
        expect(countDays(danilo.days)).toEqual({ work: 52, off: 21, holiday: 2 });
        parsed.rows.forEach((r) => {
            const c = countDays(r.days);
            expect(c.work + c.off + c.holiday).toBe(CYCLE_DAYS);
            expect(weeksOutOfPattern(r.days, parsed.dates)).toEqual([]);
        });
    });
});

describe('cartão de folga e consulta pessoal', () => {
    const cycle = { startDate: '2026-12-16', assignments: { u1: { days: 'TTTTFTTTTFTFTT'.padEnd(75, 'T') } } };

    it('isCycleActive vira em 16/12/2026', () => {
        expect(isCycleActive('2026-12-15')).toBe(false);
        expect(isCycleActive('2026-12-16')).toBe(true);
        expect(isCycleActive('2027-01-10')).toBe(true);
    });

    it('findCycleAssignment tenta cada identificador', () => {
        expect(findCycleAssignment(cycle, ['x', 'u1'])).toBe(cycle.assignments.u1);
        expect(findCycleAssignment(cycle, [undefined, 'zz'])).toBeNull();
        expect(findCycleAssignment(null, ['u1'])).toBeNull();
    });

    it('upcomingRestDays lista folgas e feriados a partir da data', () => {
        const a = { days: 'TTTTFTTTTFTHTT' };
        expect(upcomingRestDays(a, '2026-12-16', '2026-12-16', 2)).toEqual([
            { iso: '2026-12-20', code: 'F' }, { iso: '2026-12-25', code: 'F' }
        ]);
        expect(upcomingRestDays(a, '2026-12-16', '2026-12-21').map((d) => d.iso)).toEqual(['2026-12-25', '2026-12-27']);
        expect(upcomingRestDays(a, '2026-12-16', '2026-12-27')[1]).toBeUndefined();
        expect(upcomingRestDays({}, '2026-12-16', '2026-12-16')).toEqual([]);
    });

    it('personWeeks agrupa a matriz por semana e conta os descansos', () => {
        const weeks = personWeeks({ days: 'TTTTFTTTTFFTTT'.padEnd(75, 'T') });
        expect(weeks).toHaveLength(11);
        expect(weeks[0].codes).toEqual(['T', 'T', 'T', 'T', 'F']);
        expect(weeks[1].codes).toHaveLength(7);
        expect(weeks[1].rest).toBe(2);
    });
});

describe('ordem alfabética e comparação com o ciclo salvo', () => {
    it('ordena sem considerar acento nem caixa', async () => {
        const { compareByName } = await import('./schedule5x2Cycle');
        const names = ['Érica', 'ana', 'Bruno', 'Álvaro', 'zeca'];
        expect([...names].sort(compareByName)).toEqual(['Álvaro', 'ana', 'Bruno', 'Érica', 'zeca']);
    });

    it('detecta dias alterados, novos e removidos; sem mudança vira identical', async () => {
        const { diffCycle } = await import('./schedule5x2Cycle');
        const dates = ['2026-12-16', '2026-12-17', '2026-12-18'];
        const saved = {
            startDate: '2026-12-16', endDate: '2026-12-18',
            assignments: { a: { name: 'Ana', days: 'TFT' }, b: { name: 'Bia', days: 'TTF' } }
        };
        const same = diffCycle(saved, dates, [{ id: 'a', row: { name: 'Ana', days: 'TFT' } }, { id: 'b', row: { name: 'Bia', days: 'TTF' } }]);
        expect(same.identical).toBe(true);
        const d = diffCycle(saved, dates, [{ id: 'a', row: { name: 'Ana', days: 'TTF' } }, { id: 'c', row: { name: 'Caio', days: 'TTT' } }]);
        expect(d.identical).toBe(false);
        expect(d.changed[0].days).toEqual([{ iso: '2026-12-17', from: 'F', to: 'T' }, { iso: '2026-12-18', from: 'T', to: 'F' }]);
        expect(d.added).toEqual(['Caio']);
        expect(d.removed).toEqual(['Bia']);
    });
});

describe('rodízio de 3 semanas', () => {
    const header = ['Colaborador', 'Turno'];
    ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'].forEach((d) => {
        for (let w = 1; w <= 3; w += 1) header.push(`Semana ${w} ${d}`);
    });
    // colunas ordenadas por dia, depois semana: monta a linha pelo nome do cabeçalho
    const line = (name, off) => header.map((h) => {
        if (h === 'Colaborador') return name;
        if (h === 'Turno') return 'Abertura';
        const [, w, d] = /Semana (\d) (\S+)/.exec(h);
        return off[Number(w)]?.includes(d) ? 'Folga' : 'Trabalha';
    }).join(';');
    const csv = [header.join(';'), line('Ana', { 1: ['Sáb', 'Dom'], 2: ['Seg', 'Ter'], 3: ['Qua', 'Qui'] })].join('\n');

    it('lê o CSV e repete a Semana 1, 2 e 3 a partir de 16/12', () => {
        const { dates, rows, errors, rotation } = parseCycleCsv(csv);
        expect(errors).toEqual([]);
        expect(rotation).toBe(true);
        expect(dates[0]).toBe('2026-12-16');
        expect(dates).toHaveLength(75);
        const days = rows[0].days;
        // 16/12 (qua) pertence à Semana 1 (folga só sáb/dom): trabalha; 19 e 20 folgam
        expect(days.slice(0, 5)).toBe('TTTFF');
        // 21/12 (seg) começa a Semana 2: folga seg e ter
        expect(days.slice(5, 12)).toBe('FFTTTTT');
        // 28/12 começa a Semana 3: folga qua e qui
        expect(days.slice(12, 19)).toBe('TTFFTTT');
        // 04/01 volta à Semana 1
        expect(days.slice(19, 26)).toBe('TTTTTFF');
        expect(rows[0].pattern).toHaveLength(21);
    });

    it('aponta coluna faltando e valor inválido', () => {
        const bad = parseCycleCsv(csv.replace(/;Semana 3 Dom/, ''));
        expect(bad.errors[0]).toMatch(/Semana 3 Dom/);
        const invalid = parseCycleCsv(csv.replace('Folga', 'Talvez'));
        expect(invalid.errors.join(' ')).toMatch(/inválido/);
    });

    it('o modelo gerado volta a ser lido sem erros', () => {
        const parsed = parseCycleCsv(buildRotationTemplateCsv(['Ana', 'Bia']));
        expect(parsed.errors).toEqual([]);
        expect(parsed.rows.map((r) => r.name)).toEqual(['Ana', 'Bia']);
    });

    it('guarda o padrão e o rodízio no documento do ciclo', () => {
        const { dates, rows } = parseCycleCsv(csv);
        const docData = buildCycleDoc(dates, [{ id: 'u1', row: rows[0] }]);
        expect(docData.rotationWeeks).toBe(3);
        expect(docData.assignments.u1.pattern).toHaveLength(21);
    });

    it('limpa só de 16/12 em diante', () => {
        const { kept, removed } = dropAssignmentsFrom({
            '2026-12-15': [{ id: 'a' }], '2026-12-16': [{ id: 'a' }, { id: 'b' }], '2027-01-03': [{ id: 'c' }]
        });
        expect(Object.keys(kept)).toEqual(['2026-12-15']);
        expect(removed).toBe(3);
    });
});

describe('semanas visíveis', () => {
    it('mostra só as semanas 1 a 3: 16/12 a 03/01 (19 dias), com a semana 1 parcial', () => {
        const dates = buildCycleDates();
        expect(visibleDayCount(dates)).toBe(19);
        const weeks = groupWeeks(dates.slice(0, 19));
        expect(weeks).toHaveLength(3);
        expect(weeks[0].dates).toHaveLength(5);
        expect(weeks[2].dates[weeks[2].dates.length - 1]).toBe('2027-01-03');
    });
});

describe('semana atual do rodízio de 3 semanas', () => {
    it('conta 1, 2 e 3 e volta à 1, sempre de segunda a domingo', () => {
        expect(rotationWeekOf('2026-12-13')).toBeNull();
        expect(rotationWeekOf('2026-12-14')).toMatchObject({ number: 1, from: '2026-12-14', to: '2026-12-20', restartsOn: '2027-01-04' });
        expect(rotationWeekOf('2026-12-20').number).toBe(1);
        expect(rotationWeekOf('2026-12-21').number).toBe(2);
        expect(rotationWeekOf('2027-01-03')).toMatchObject({ number: 3, restartsOn: '2027-01-04' });
        expect(rotationWeekOf('2027-01-04').number).toBe(1);
        expect(rotationWeekOf('2027-01-12')).toMatchObject({ number: 2, restartsOn: '2027-01-25' });
        expect(rotationWeekOf('2027-02-28').number).toBe(2);
    });
});

describe('folgas do ciclo na Escala de Folgas', () => {
    // 16/12 qua T, 17 qui F, 18 sex H, 19 sáb F, 20 dom T ...
    const cycle = { startDate: '2026-12-16', dayCount: 75, assignments: { a: { days: 'TFHFT'.padEnd(75, 'T') }, b: { days: 'FTTTT'.padEnd(75, 'T') } } };
    const colabs = [{ id: 'a', name: 'Ana' }, { id: 'b', name: 'Bia' }, { id: 'c', name: 'Sem escala' }];

    it('lista Folga e Feriado do ciclo por data, só para quem tem escala', () => {
        const r = deriveCycleDayOffs({ cycle, year: 2026, month: 11, collaborators: colabs });
        expect(Object.keys(r)).toEqual(['2026-12-16', '2026-12-17', '2026-12-18', '2026-12-19']);
        expect(r['2026-12-16'].map((c) => c.id)).toEqual(['b']);
        expect(r['2026-12-17']).toEqual([expect.objectContaining({ id: 'a', auto: true, cycle: true })]);
        expect(r['2026-12-18'][0].holiday).toBe(true);
    });

    it('não gera nada antes do ciclo nem sem ciclo', () => {
        expect(deriveCycleDayOffs({ cycle, year: 2026, month: 10, collaborators: colabs })).toEqual({});
        expect(deriveCycleDayOffs({ cycle: null, year: 2026, month: 11, collaborators: colabs })).toEqual({});
    });
});
