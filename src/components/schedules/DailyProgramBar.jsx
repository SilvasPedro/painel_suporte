import React from 'react';
import { CalendarClock, Eye, ArrowLeft, Trash2, CheckCircle2, Pencil, AlertTriangle, X } from 'lucide-react';
import { effectiveAtMs, formatCountdown } from '../../utils/dailyScheduleProgram';
import { isoToBr } from '../../utils/schedule5x2Cycle';

const weekdayName = (iso) => new Date(`${iso}T12:00:00Z`).toLocaleDateString('pt-BR', { weekday: 'long', timeZone: 'UTC' });

const Btn = ({ onClick, icon, children, tone = 'neutral', title }) => {
    const Icon = icon;
    return (
    <button
        type="button"
        onClick={onClick}
        title={title}
        className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 border shadow-2xs transition-all cursor-pointer active:scale-95 ${
            tone === 'primary' ? 'bg-blue-600 hover:bg-blue-700 text-white border-blue-700'
                : tone === 'danger' ? 'bg-surface hover:bg-red-50 text-red-700 border-red-200'
                    : 'bg-surface hover:bg-subtle text-secondary-hub border-subtle hover:border-strong'
        }`}
    >
        <Icon className="w-3.5 h-3.5" />
        {children}
    </button>
    );
};

/**
 * Faixa de vigência da Escala Diária: mostra o que vale agora, a escala programada (com contagem
 * regressiva até 00:00) e leva ao modo de edição/visualização da escala programada.
 */
export default function DailyProgramBar({
    now, pending, promotedSince, programMode, readOnly, importReport,
    onOpenProgram, onBackToCurrent, onCancelProgram, onDismissReport
}) {
    const startMs = pending ? effectiveAtMs(pending.effectiveDate) : 0;
    const countdown = pending ? formatCountdown(startMs - now.getTime()) : '';

    return (
        <div className="space-y-2.5 mb-4">
            {programMode ? (
                <div className="flex items-center justify-between flex-wrap gap-2.5 bg-blue-50 border border-blue-200 text-blue-900 p-3 rounded-2xl">
                    <div className="flex items-center gap-2.5 min-w-0">
                        <div className="p-1.5 rounded-lg bg-white/80 shrink-0">{readOnly ? <Eye className="w-4 h-4 text-blue-600" /> : <Pencil className="w-4 h-4 text-blue-600" />}</div>
                        <div className="min-w-0">
                            <p className="text-xs font-black uppercase tracking-wider">
                                {readOnly ? 'Visualizando a escala programada' : 'Editando a escala programada'}
                            </p>
                            <p className="text-xs">
                                {pending
                                    ? <>Começa em <strong className="capitalize">{weekdayName(pending.effectiveDate)}, {isoToBr(pending.effectiveDate)}</strong> às 00:00 ({countdown}). Hoje continua valendo a escala vigente.</>
                                    : 'Rascunho ainda não programado. A escala vigente continua valendo até você programar o início.'}
                            </p>
                        </div>
                    </div>
                    <Btn onClick={onBackToCurrent} icon={ArrowLeft}>Voltar à escala vigente</Btn>
                </div>
            ) : pending ? (
                <div className="flex items-center justify-between flex-wrap gap-2.5 bg-amber-50 border border-amber-200 text-amber-900 p-3 rounded-2xl">
                    <div className="flex items-center gap-2.5 min-w-0">
                        <div className="p-1.5 rounded-lg bg-white/80 shrink-0"><CalendarClock className="w-4 h-4 text-amber-600" /></div>
                        <div className="min-w-0">
                            <p className="text-xs font-black uppercase tracking-wider">Nova escala programada</p>
                            <p className="text-xs">
                                Começa em <strong className="capitalize">{weekdayName(pending.effectiveDate)}, {isoToBr(pending.effectiveDate)}</strong> às <strong>00:00</strong> · {countdown}.
                                {' '}Até lá, vale a escala abaixo.
                            </p>
                        </div>
                    </div>
                    <div className="flex items-center gap-2">
                        <Btn onClick={onOpenProgram} icon={readOnly ? Eye : Pencil} tone="primary">{readOnly ? 'Ver escala programada' : 'Ver / editar programada'}</Btn>
                        {!readOnly && <Btn onClick={onCancelProgram} icon={Trash2} tone="danger" title="Cancela a programação e mantém a escala vigente">Cancelar programação</Btn>}
                    </div>
                </div>
            ) : (
                <div className="flex items-center justify-between flex-wrap gap-2.5 bg-surface border border-subtle p-3 rounded-2xl shadow-2xs">
                    <div className="flex items-center gap-2.5 min-w-0">
                        {promotedSince ? <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" /> : <CalendarClock className="w-4 h-4 text-muted-hub shrink-0" />}
                        <p className="text-xs text-secondary-hub">
                            {promotedSince
                                ? <>Escala em vigor desde <strong className="text-primary-hub capitalize">{weekdayName(promotedSince)}, {isoToBr(promotedSince)}</strong> às 00:00 (programada).</>
                                : 'Nenhuma nova escala programada. A escala abaixo é a vigente.'}
                        </p>
                    </div>
                    {!readOnly && <Btn onClick={onOpenProgram} icon={CalendarClock} tone="primary" title="Montar uma nova escala e programar o dia em que ela passa a valer">Programar nova escala</Btn>}
                </div>
            )}

            {importReport && (
                <div className={`rounded-2xl border p-3 text-xs ${importReport.unmatched.length ? 'bg-amber-50 border-amber-200 text-amber-900' : 'bg-emerald-50 border-emerald-200 text-emerald-900'}`}>
                    <div className="flex items-start justify-between gap-3">
                        <div className="space-y-1.5 min-w-0">
                            <p className="font-black flex items-center gap-1.5">
                                {importReport.unmatched.length ? <AlertTriangle className="w-4 h-4" /> : <CheckCircle2 className="w-4 h-4" />}
                                {importReport.fileName ? `${importReport.fileName}: ` : ''}{importReport.total} alocações importadas
                                {importReport.unmatched.length > 0 && ` · ${importReport.unmatched.length} ${importReport.unmatched.length === 1 ? 'nome' : 'nomes'} sem colaborador`}
                            </p>
                            {importReport.unmatched.length > 0 && (
                                <p>
                                    Não encontrados entre os colaboradores ativos (ficaram de fora; arraste-os pela lista de colaboradores ou corrija o nome no arquivo):{' '}
                                    <strong>{importReport.unmatched.map((u) => `${u.name} (${u.count} ${u.count === 1 ? 'dia' : 'dias'})`).join(', ')}</strong>.
                                </p>
                            )}
                            {importReport.fuzzy.length > 0 && (
                                <p>Nomes ligados por semelhança, confira: {importReport.fuzzy.map((f) => `${f.csv} → ${f.system}`).join('; ')}.</p>
                            )}
                            {importReport.duplicates.length > 0 && (
                                <p>Repetidos no mesmo dia (vale o primeiro): {importReport.duplicates.join(', ')}.</p>
                            )}
                        </div>
                        <button type="button" onClick={onDismissReport} className="p-1 rounded-md hover:bg-black/5 cursor-pointer shrink-0" aria-label="Fechar aviso" title="Fechar aviso">
                            <X className="w-3.5 h-3.5" />
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}
