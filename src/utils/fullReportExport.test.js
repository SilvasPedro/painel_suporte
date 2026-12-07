import { describe, it, expect } from 'vitest';
import {
    parseAnyDate, getPeriodRange, periodFileTag, filterDatasets, buildReportSheets, buildReportFilename, writeWorkbook,
} from './fullReportExport';

const colabs = [
    { id: 'a', name: 'Ana Souza', shift: 'Manhã I' },
    { id: 'b', name: 'Bruno Lima', shift: 'Tarde I' },
];

const datasets = {
    feedbacks: [
        { id: 'f1', colabId: 'a', date: '2026-11-05', type: 'Elogio', comment: 'Ótimo', read: true },
        { id: 'f2', colabId: 'a', date: '2026-12-01', type: 'Orientação', comment: 'Dezembro' },
        { id: 'f3', colabId: 'b', date: '2026-11-30', type: 'Ponto de Melhoria', comment: 'Último dia' },
        { id: 'f4', colabId: 'b', createdAt: { toDate: () => new Date(2026, 10, 12) }, type: 'Elogio' },
    ],
    weekly: [{ id: 'w1', colabId: 'a', date: '2026-11-10', Atendimentos_Finalizados: 40 }],
    monthly: [
        { id: 'm1', colabId: 'a', referenceMonth: '2026-11', classification: 'Positiva', contentMarkdown: '## ok' },
        { id: 'm2', colabId: 'a', referenceMonth: '2026-10', classification: 'Neutra' },
    ],
    audits: [{ id: 'q1', colabId: 'b', date: '2026-11-15', status: 'Conforme', score: 90 }],
    reports: [
        { id: 'r1', title: 'Aberto', status: 'Pendente', creatorId: 'a', createdAt: new Date(2026, 10, 3) },
        { id: 'r2', title: 'Fechado', status: 'Resolvido', creatorId: 'a', createdAt: new Date(2026, 10, 4) },
        { id: 'r3', title: 'Atribuído ao Bruno', status: 'Em Andamento', creatorId: 'a', assignedToId: 'b', createdAt: new Date(2026, 10, 20) },
        { id: 'r4', title: 'Outubro', status: 'Pendente', creatorId: 'b', createdAt: new Date(2026, 9, 31) },
    ],
};

describe('parseAnyDate / período', () => {
    it('lê os formatos de data do app', () => {
        expect(parseAnyDate('2026-11-05').getDate()).toBe(5);
        expect(parseAnyDate('05/11/2026').getMonth()).toBe(10);
        expect(parseAnyDate({ seconds: 1793000000 })).toBeInstanceOf(Date);
        expect(parseAnyDate('')).toBeNull();
        expect(parseAnyDate('lixo')).toBeNull();
    });

    it('mês vira intervalo do dia 1 ao último dia, inclusive', () => {
        const r = getPeriodRange({ mode: 'month', month: '2026-11' });
        expect(r.start.getDate()).toBe(1);
        expect(r.end.getDate()).toBe(30);
        expect(r.label).toBe('novembro de 2026');
        expect(getPeriodRange({ mode: 'month', month: '2028-02' }).end.getDate()).toBe(29);
    });

    it('gera tag de arquivo', () => {
        expect(periodFileTag({ mode: 'month', month: '2026-11' })).toBe('2026-11');
        expect(periodFileTag({ mode: 'all' })).toBe('todo-historico');
    });
});

describe('filterDatasets', () => {
    const nov = { mode: 'month', month: '2026-11' };

    it('novembro, equipe toda: pega 1º e último dia e ignora dezembro', () => {
        const f = filterDatasets(datasets, { period: nov });
        expect(f.feedbacks.map((i) => i.id).sort()).toEqual(['f1', 'f3', 'f4']);
        expect(f.weekly).toHaveLength(1);
        expect(f.audits).toHaveLength(1);
    });

    it('análise 1:1 usa o mês de referência', () => {
        expect(filterDatasets(datasets, { period: nov }).monthly.map((i) => i.id)).toEqual(['m1']);
    });

    it('por colaborador', () => {
        const f = filterDatasets(datasets, { period: nov, colabIds: ['b'] });
        expect(f.feedbacks.map((i) => i.id).sort()).toEqual(['f3', 'f4']);
        expect(f.weekly).toHaveLength(0);
        expect(f.audits).toHaveLength(1);
    });

    it('chamados: só abertos por padrão; colaborador conta como solicitante ou responsável', () => {
        expect(filterDatasets(datasets, { period: nov }).reports.map((r) => r.id).sort()).toEqual(['r1', 'r3']);
        expect(filterDatasets(datasets, { period: nov, onlyOpenReports: false }).reports.map((r) => r.id).sort()).toEqual(['r1', 'r2', 'r3']);
        expect(filterDatasets(datasets, { period: nov, colabIds: ['b'] }).reports.map((r) => r.id)).toEqual(['r3']);
    });

    it('todo o histórico não corta nada', () => {
        const f = filterDatasets(datasets, { period: { mode: 'all' }, onlyOpenReports: false });
        expect(f.feedbacks).toHaveLength(4);
        expect(f.reports).toHaveLength(4);
    });

    it('registro sem data fica de fora quando há período', () => {
        const f = filterDatasets({ feedbacks: [{ id: 'x', colabId: 'a' }] }, { period: nov });
        expect(f.feedbacks).toHaveLength(0);
    });
});

describe('buildReportSheets / arquivo', () => {
    const filtered = filterDatasets(datasets, { period: { mode: 'month', month: '2026-11' } });
    const sheets = buildReportSheets({ filtered, collaborators: colabs, meta: { periodLabel: 'novembro de 2026' } });

    it('cria as 6 abas e resume por colaborador', () => {
        expect(sheets.map((s) => s.name)).toEqual(['Resumo', 'Feedbacks', 'Desempenho', 'Análise 1-1', 'Auditorias QA', 'Chamados']);
        const resumo = sheets[0].rows;
        const ana = resumo.find((r) => r[0] === 'Ana Souza');
        expect(ana[2]).toBe(1); // feedbacks
        expect(ana[3]).toBe(1); // elogios
        expect(ana[13]).toBe(2); // chamados criados em aberto (r1, r3)
        const bruno = resumo.find((r) => r[0] === 'Bruno Lima');
        expect(bruno[12]).toBe('100%');
        expect(bruno[14]).toBe(1); // responsável por r3
    });

    it('todas as linhas têm o mesmo número de colunas do cabeçalho', () => {
        sheets.forEach((s) => s.rows.forEach((r) => expect(r).toHaveLength(s.columns.length)));
    });

    it('nome de arquivo', () => {
        expect(buildReportFilename({ period: { mode: 'month', month: '2026-11' }, scopeNames: ['Ana Souza'] })).toBe('hubdesk_relatorio_completo_Ana_Souza_2026-11.xlsx');
        expect(buildReportFilename({ period: { mode: 'all' }, scopeNames: [] })).toBe('hubdesk_relatorio_completo_equipe_todo-historico.xlsx');
    });

    it('grava um .xlsx válido (zip)', async () => {
        const buf = await writeWorkbook(sheets);
        const bytes = new Uint8Array(buf);
        expect(bytes[0]).toBe(0x50); // 'P'
        expect(bytes[1]).toBe(0x4b); // 'K'
        expect(bytes.length).toBeGreaterThan(2000);
    });
});
