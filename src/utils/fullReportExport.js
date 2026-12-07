/**
 * Relatório Completo (Excel com várias abas): feedbacks, desempenho semanal, análise mensal 1:1,
 * auditorias QA e chamados, por colaborador ou de forma massiva, com período por mês, intervalo ou tudo.
 *
 * Aqui ficam só funções puras (filtro de período/colaborador e montagem das abas). A leitura do
 * Firestore está em `services/fullReportService.js` e a gravação do .xlsx em `writeWorkbook`.
 */
import { calculatePerformanceScore, getHuggyStats } from './scoringCalculations';

export const CLOSED_STATUSES = ['Resolvido', 'Cancelado'];
const MAX_CELL = 32000; // limite do Excel é 32767 caracteres por célula

/** Qualquer formato de data do app (Timestamp, Date, ISO, DD/MM/AAAA, {seconds}) -> Date local ou null. */
export const parseAnyDate = (v) => {
    if (v === null || v === undefined || v === '') return null;
    if (typeof v.toDate === 'function') return v.toDate();
    if (v instanceof Date) return Number.isNaN(v.getTime()) ? null : v;
    if (typeof v === 'object' && typeof v.seconds === 'number') return new Date(v.seconds * 1000);
    if (typeof v === 'string') {
        const s = v.trim();
        let m = s.match(/^(\d{4})-(\d{2})-(\d{2})$/);
        if (m) return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
        m = s.match(/^(\d{2})\/(\d{2})\/(\d{4})/);
        if (m) return new Date(Number(m[3]), Number(m[2]) - 1, Number(m[1]));
        const d = new Date(s);
        return Number.isNaN(d.getTime()) ? null : d;
    }
    if (typeof v === 'number') return new Date(v);
    return null;
};

export const formatDateBR = (v) => {
    const d = parseAnyDate(v);
    return d ? d.toLocaleDateString('pt-BR') : '';
};

export const formatDateTimeBR = (v) => {
    const d = parseAnyDate(v);
    return d ? `${d.toLocaleDateString('pt-BR')} ${d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}` : '';
};

const MONTHS = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];

/** 'YYYY-MM' -> 'novembro de 2026' */
export const formatMonthLabel = (ym) => {
    const m = /^(\d{4})-(\d{2})$/.exec(ym || '');
    return m ? `${MONTHS[Number(m[2]) - 1]} de ${m[1]}` : '';
};

/**
 * Período -> intervalo [start, end] inclusivo (end = 23:59:59.999). `null` nas pontas = sem limite.
 * period: { mode: 'month', month: 'YYYY-MM' } | { mode: 'range', from: 'YYYY-MM-DD', to: 'YYYY-MM-DD' } | { mode: 'all' }
 */
export const getPeriodRange = (period = { mode: 'all' }) => {
    if (period.mode === 'month') {
        const m = /^(\d{4})-(\d{2})$/.exec(period.month || '');
        if (!m) return { start: null, end: null, label: 'Todo o histórico' };
        const y = Number(m[1]);
        const mo = Number(m[2]) - 1;
        return { start: new Date(y, mo, 1), end: new Date(y, mo + 1, 0, 23, 59, 59, 999), label: formatMonthLabel(period.month) };
    }
    if (period.mode === 'range') {
        const start = parseAnyDate(period.from);
        const endBase = parseAnyDate(period.to);
        const end = endBase ? new Date(endBase.getFullYear(), endBase.getMonth(), endBase.getDate(), 23, 59, 59, 999) : null;
        const label = `${start ? formatDateBR(start) : 'início'} a ${endBase ? formatDateBR(endBase) : 'hoje'}`;
        return { start, end, label };
    }
    return { start: null, end: null, label: 'Todo o histórico' };
};

/** Nome de arquivo curto do período: 2026-11, 2026-11-01_a_2026-11-30 ou todo-historico. */
export const periodFileTag = (period = { mode: 'all' }) => {
    if (period.mode === 'month' && period.month) return period.month;
    if (period.mode === 'range') return `${period.from || 'inicio'}_a_${period.to || 'hoje'}`;
    return 'todo-historico';
};

const inRange = (d, { start, end }) => {
    if (!start && !end) return true;
    if (!d) return false; // sem data não dá para afirmar que está no período
    if (start && d < start) return false;
    if (end && d > end) return false;
    return true;
};

/** Data usada para filtrar cada tipo de registro. */
const itemDate = (item) => parseAnyDate(item.date) || parseAnyDate(item.createdAt);

const colabIdOf = (item) => item.colabId || item.collaboratorId || '';

/** Análise 1:1: o período é o mês de referência (YYYY-MM); sobrepõe o intervalo se o mês tocar nele. */
const monthlyInRange = (item, range) => {
    if (!range.start && !range.end) return true;
    const m = /^(\d{4})-(\d{2})$/.exec(item.referenceMonth || '');
    if (!m) return inRange(parseAnyDate(item.createdAt), range);
    const first = new Date(Number(m[1]), Number(m[2]) - 1, 1);
    const last = new Date(Number(m[1]), Number(m[2]), 0, 23, 59, 59, 999);
    if (range.start && last < range.start) return false;
    if (range.end && first > range.end) return false;
    return true;
};

/**
 * Filtra os conjuntos por período e colaboradores.
 * colabIds vazio/nulo = todos. Chamados entram quando o colaborador é o solicitante OU o responsável.
 */
export const filterDatasets = (datasets, { period, colabIds, onlyOpenReports = true } = {}) => {
    const range = getPeriodRange(period);
    const ids = Array.isArray(colabIds) && colabIds.length ? new Set(colabIds) : null;
    const byColab = (item) => !ids || ids.has(colabIdOf(item));

    const simple = (list) => (list || []).filter((i) => byColab(i) && inRange(itemDate(i), range));

    const reports = (datasets.reports || []).filter((r) => {
        if (ids && !ids.has(r.creatorId) && !ids.has(r.assignedToId) && !ids.has(r.assigned_to) && !ids.has(r.assigneeId)) return false;
        if (onlyOpenReports && CLOSED_STATUSES.includes(r.status)) return false;
        return inRange(parseAnyDate(r.createdAt), range);
    });

    return {
        feedbacks: simple(datasets.feedbacks),
        weekly: simple(datasets.weekly),
        monthly: (datasets.monthly || []).filter((i) => byColab(i) && monthlyInRange(i, range)),
        audits: simple(datasets.audits),
        reports,
    };
};

const clip = (v) => {
    if (v === null || v === undefined) return '';
    const s = Array.isArray(v) ? v.join(', ') : String(v);
    return s.length > MAX_CELL ? `${s.slice(0, MAX_CELL)}… (texto cortado)` : s;
};

const processName = (item, qaProcesses = {}) => {
    const proc = qaProcesses[item.processId];
    if (typeof proc === 'string') return proc;
    if (proc && typeof proc === 'object') return proc.name || proc.title || proc.processName || item.processId;
    return item.processName || item.process || 'Geral';
};

const byDateDesc = (a, b) => (itemDate(b)?.getTime() || 0) - (itemDate(a)?.getTime() || 0);

/**
 * Monta as abas do relatório. Cada aba: { name, columns: [{ header, width }], rows: any[][] }.
 * `collaborators`: lista { id, name, shift, active } para nomes e para o Resumo.
 */
export const buildReportSheets = ({ filtered, collaborators = [], qaProcesses = {}, meta = {} }) => {
    const nameOf = (item) => {
        const id = colabIdOf(item);
        return collaborators.find((c) => c.id === id)?.name || item.colabName || item.collaboratorName || id || 'Não identificado';
    };

    const feedbackRows = [...filtered.feedbacks].sort(byDateDesc).map((i) => [
        formatDateBR(itemDate(i)), nameOf(i), i.type || 'Geral', i.protocol || '', i.method || '',
        i.createdBy || 'Gestão', i.read ? 'Lido' : 'Pendente', formatDateTimeBR(i.readAt), clip(i.tags), clip(i.comment),
    ]);

    const weeklyRows = [...filtered.weekly].sort(byDateDesc).map((i) => {
        const h = getHuggyStats(i);
        return [
            formatDateBR(itemDate(i)), nameOf(i), Number(i.Atendimentos_Finalizados) || 0, h.iniciados ?? '', h.volume,
            h.percentual ?? '', Number(i.Ligacoes_Atendidas) || 0, Number(i.Ligacoes_Realizadas) || 0, Number(i.Ligacoes_Perdidas) || 0,
            i.TMA_Telefonia || '', i.TMA_Huggy || '', i.TME_Telefonia || '', calculatePerformanceScore(i),
            i.evaluatorName || i.createdBy || 'Sistema', clip(i.notes || i.comment),
        ];
    });

    const monthlyRows = [...filtered.monthly]
        .sort((a, b) => (b.referenceMonth || '').localeCompare(a.referenceMonth || ''))
        .map((i) => [
            i.referenceMonth || '', nameOf(i), i.classification || '', i.title || '', i.evaluatorName || '',
            i.read ? 'Ciente' : 'Pendente', formatDateTimeBR(i.readAt), clip(i.contentMarkdown || i.content || i.comment),
        ]);

    const auditRows = [...filtered.audits].sort(byDateDesc).map((i) => [
        formatDateBR(itemDate(i)), nameOf(i), processName(i, qaProcesses), i.status || '',
        i.score !== undefined && i.score !== null ? i.score : '', i.protocol || '',
        i.evaluatorName || i.auditorName || '', clip(i.notes),
    ]);

    const reportRows = [...filtered.reports]
        .sort((a, b) => (parseAnyDate(b.createdAt)?.getTime() || 0) - (parseAnyDate(a.createdAt)?.getTime() || 0))
        .map((r) => [
            formatDateBR(r.createdAt), r.title || '', r.type || r.category || '', r.priority || '', r.status || '',
            r.creatorName || '', r.assignedToName || '', formatDateBR(r.targetDueDate), formatDateBR(r.updatedAt),
            Array.isArray(r.attachments) ? r.attachments.length : 0, clip(r.description),
            clip(r.adminComment), clip(r.solution || r.closingComment),
        ]);

    // Resumo por colaborador: só quem tem algum registro no recorte
    const summaryMap = new Map();
    const row = (id, name) => {
        if (!summaryMap.has(id)) {
            summaryMap.set(id, { name, shift: collaborators.find((c) => c.id === id)?.shift || '', fb: 0, elogio: 0, melhoria: 0, orient: 0, fbPend: 0, evals: 0, scoreSum: 0, finalizados: 0, mensais: 0, audits: 0, conformes: 0, chamCriados: 0, chamResp: 0 });
        }
        return summaryMap.get(id);
    };
    filtered.feedbacks.forEach((i) => { const r = row(colabIdOf(i), nameOf(i)); r.fb++; if (i.type === 'Elogio') r.elogio++; else if (i.type === 'Ponto de Melhoria') r.melhoria++; else if (i.type === 'Orientação') r.orient++; if (!i.read) r.fbPend++; });
    filtered.weekly.forEach((i) => { const r = row(colabIdOf(i), nameOf(i)); r.evals++; r.scoreSum += calculatePerformanceScore(i); r.finalizados += Number(i.Atendimentos_Finalizados) || 0; });
    filtered.monthly.forEach((i) => { row(colabIdOf(i), nameOf(i)).mensais++; });
    filtered.audits.forEach((i) => { const r = row(colabIdOf(i), nameOf(i)); r.audits++; if (i.status === 'Conforme') r.conformes++; });
    filtered.reports.forEach((rep) => {
        if (rep.creatorId) { const c = collaborators.find((x) => x.id === rep.creatorId); row(rep.creatorId, c?.name || rep.creatorName || rep.creatorId).chamCriados++; }
        const respId = rep.assignedToId || rep.assigned_to || rep.assigneeId;
        if (respId) { const c = collaborators.find((x) => x.id === respId); row(respId, c?.name || rep.assignedToName || respId).chamResp++; }
    });

    const summaryRows = [...summaryMap.values()]
        .sort((a, b) => a.name.localeCompare(b.name))
        .map((r) => [
            r.name, r.shift, r.fb, r.elogio, r.melhoria, r.orient, r.fbPend, r.evals,
            r.evals ? Math.round(r.scoreSum / r.evals) : '', r.finalizados, r.mensais, r.audits,
            r.audits ? `${Math.round((r.conformes / r.audits) * 100)}%` : '', r.chamCriados, r.chamResp,
        ]);

    const w = (header, width) => ({ header, width });

    return [
        {
            name: 'Resumo',
            info: [
                ['Relatório Completo Hubdesk'],
                ['Período', meta.periodLabel || 'Todo o histórico'],
                ['Colaboradores', meta.scopeLabel || 'Todos'],
                ['Chamados', meta.onlyOpenReports ? 'Somente em aberto' : 'Todos os status'],
                ['Gerado em', meta.generatedAt || new Date().toLocaleString('pt-BR')],
                ['Gerado por', meta.generatedBy || ''],
            ],
            columns: [w('Colaborador', 28), w('Turno', 14), w('Feedbacks', 11), w('Elogios', 9), w('Melhorias', 11), w('Orientações', 12), w('Feedbacks pendentes', 19), w('Avaliações semanais', 19), w('Pontuação média', 16), w('Atend. finalizados', 17), w('Análises 1:1', 13), w('Auditorias QA', 14), w('Conformidade', 14), w('Chamados criados', 16), w('Chamados responsável', 20)],
            rows: summaryRows,
        },
        { name: 'Feedbacks', columns: [w('Data', 12), w('Colaborador', 26), w('Tipo', 18), w('Protocolo', 16), w('Canal', 14), w('Autor', 20), w('Leitura', 11), w('Lido em', 17), w('Tags', 20), w('Comentário', 70)], rows: feedbackRows },
        { name: 'Desempenho', columns: [w('Data', 12), w('Colaborador', 26), w('Atend. finalizados', 17), w('Huggy iniciados', 15), w('Huggy finalizados', 16), w('% Huggy', 9), w('Lig. atendidas', 14), w('Lig. realizadas', 15), w('Lig. perdidas', 13), w('TMA telefonia', 14), w('TMA Huggy', 12), w('TME telefonia', 14), w('Pontuação', 11), w('Avaliador', 20), w('Observações', 60)], rows: weeklyRows },
        { name: 'Análise 1-1', columns: [w('Mês ref.', 10), w('Colaborador', 26), w('Classificação', 15), w('Título', 30), w('Avaliador', 20), w('Ciência', 11), w('Ciente em', 17), w('Conteúdo', 90)], rows: monthlyRows },
        { name: 'Auditorias QA', columns: [w('Data', 12), w('Colaborador', 26), w('Processo', 28), w('Status', 14), w('Nota', 8), w('Protocolo', 16), w('Auditor', 20), w('Observações', 70)], rows: auditRows },
        { name: 'Chamados', columns: [w('Abertura', 12), w('Título', 40), w('Tipo', 18), w('Prioridade', 11), w('Status', 14), w('Solicitante', 22), w('Responsável', 22), w('Prazo', 12), w('Atualizado', 12), w('Anexos', 8), w('Descrição', 70), w('Parecer da gestão', 50), w('Solução / encerramento', 50)], rows: reportRows },
    ];
};

/** Nome do arquivo: hubdesk_relatorio_completo[_Nome]_2026-11 */
export const buildReportFilename = ({ period, scopeNames = [] }) => {
    const who = scopeNames.length === 1 ? `_${scopeNames[0].normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^\w]+/g, '_')}` : scopeNames.length > 1 ? `_${scopeNames.length}_colaboradores` : '_equipe';
    return `hubdesk_relatorio_completo${who}_${periodFileTag(period)}.xlsx`;
};

/** Grava o .xlsx (exceljs carregado sob demanda para não pesar o bundle inicial). */
export const writeWorkbook = async (sheets) => {
    const ExcelJS = (await import('exceljs')).default;
    const wb = new ExcelJS.Workbook();
    wb.creator = 'Hubdesk';
    wb.created = new Date();

    sheets.forEach((s) => {
        const ws = wb.addWorksheet(s.name);
        let headerRowIdx = 1;
        if (s.info?.length) {
            s.info.forEach((line, i) => {
                const r = ws.addRow(line);
                if (i === 0) { r.font = { bold: true, size: 14 }; } else { r.getCell(1).font = { bold: true }; }
            });
            ws.addRow([]);
            headerRowIdx = s.info.length + 2;
        }
        const header = ws.addRow(s.columns.map((c) => c.header));
        header.font = { bold: true, color: { argb: 'FFFFFFFF' } };
        header.eachCell((cell) => {
            cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFB91C1C' } };
            cell.alignment = { vertical: 'middle', wrapText: true };
        });
        s.columns.forEach((c, i) => { ws.getColumn(i + 1).width = c.width; });
        s.rows.forEach((r) => {
            const added = ws.addRow(r);
            added.alignment = { vertical: 'top', wrapText: true };
        });
        ws.views = [{ state: 'frozen', ySplit: headerRowIdx }];
        if (s.rows.length) ws.autoFilter = { from: { row: headerRowIdx, column: 1 }, to: { row: headerRowIdx, column: s.columns.length } };
    });

    return wb.xlsx.writeBuffer();
};
