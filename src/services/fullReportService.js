import { fetchQueryOnce } from './dataCache';
import {
    filterDatasets, buildReportSheets, writeWorkbook, buildReportFilename, getPeriodRange,
} from '../utils/fullReportExport';
import { downloadBlob } from '../utils/dataExport';

const XLSX_MIME = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

/**
 * Lê os dados direto do servidor (sem o teto de FinOps das telas e sem cache: maxAge 0).
 * Com UM colaborador, os conjuntos que têm `colabId` são consultados já filtrados no servidor.
 * Chamados e qa_processes são lidos inteiros (o filtro por solicitante/responsável é feito no cliente).
 */
const loadDatasets = async (colabIds) => {
    const single = colabIds?.length === 1 ? colabIds[0] : null;
    const opts = single ? { where: [['colabId', '==', single]] } : {};
    const [feedbacks, weekly, monthly, audits, reports] = await Promise.all([
        fetchQueryOnce('feedbacks', opts, 0),
        fetchQueryOnce('weekly_evaluations', opts, 0),
        fetchQueryOnce('monthly_evaluations', opts, 0),
        fetchQueryOnce('qa_audits', opts, 0),
        fetchQueryOnce('critical_reports', {}, 0),
    ]);
    return { feedbacks, weekly, monthly, audits, reports };
};

/**
 * Gera e baixa o Relatório Completo (.xlsx).
 * @param {{ period: object, colabIds: string[], onlyOpenReports: boolean, collaborators: Array<{id:string,name:string,shift?:string}>, qaProcesses?: object, generatedBy?: string }} params
 * @returns {Promise<{ filename: string, counts: Record<string, number> }>}
 */
export const exportFullReport = async ({ period, colabIds = [], onlyOpenReports = true, collaborators = [], qaProcesses = {}, generatedBy = '' }) => {
    const datasets = await loadDatasets(colabIds);
    const filtered = filterDatasets(datasets, { period, colabIds, onlyOpenReports });

    const scopeNames = colabIds.map((id) => collaborators.find((c) => c.id === id)?.name || id);
    const sheets = buildReportSheets({
        filtered,
        collaborators,
        qaProcesses,
        meta: {
            periodLabel: getPeriodRange(period).label,
            scopeLabel: scopeNames.length ? scopeNames.join(', ') : 'Todos os colaboradores',
            onlyOpenReports,
            generatedBy,
        },
    });

    const buffer = await writeWorkbook(sheets);
    const filename = buildReportFilename({ period, scopeNames });
    downloadBlob(new Blob([buffer], { type: XLSX_MIME }), filename);

    return {
        filename,
        counts: {
            feedbacks: filtered.feedbacks.length,
            desempenho: filtered.weekly.length,
            analises: filtered.monthly.length,
            auditorias: filtered.audits.length,
            chamados: filtered.reports.length,
        },
    };
};
