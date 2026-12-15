import React, { useEffect } from 'react';
import { CalendarClock, X, Loader2, AlertTriangle, ArrowRight } from 'lucide-react';
import { DAY_LABELS, ROLE_LABELS } from '../../utils/dailyScheduleProgram';
import { isoToBr } from '../../utils/schedule5x2Cycle';

const weekdayName = (iso) => new Date(`${iso}T12:00:00Z`).toLocaleDateString('pt-BR', { weekday: 'long', timeZone: 'UTC' });

/**
 * Confirmação da programação da nova Escala Diária: escolhe o dia de início (sempre 00:00, horário de
 * Brasília) e mostra o que muda em relação à escala vigente antes de gravar.
 */
export default function ProgramScheduleModal({
    open, date, minDate, onDateChange, total, diff, replacing, saving, onConfirm, onClose
}) {
    useEffect(() => {
        if (!open) return undefined;
        const onKey = (e) => { if (e.key === 'Escape' && !saving) onClose(); };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [open, saving, onClose]);

    if (!open) return null;

    const dateValid = Boolean(date) && date >= minDate;
    const canConfirm = dateValid && total > 0 && !saving;

    return (
        <div
            className="fixed inset-0 bg-zinc-950/75 flex items-center justify-center p-4 z-[999] backdrop-blur-sm"
            onClick={(e) => { if (e.target === e.currentTarget && !saving) onClose(); }}
        >
            <div role="dialog" aria-modal="true" aria-labelledby="program-schedule-title" className="bg-surface rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden border border-subtle flex flex-col max-h-[90vh]">
                <div className="p-5 pb-3 flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                        <div className="w-11 h-11 rounded-2xl bg-blue-50 border border-blue-100 flex items-center justify-center text-blue-600 shrink-0">
                            <CalendarClock className="w-5 h-5" />
                        </div>
                        <div>
                            <h2 id="program-schedule-title" className="font-brand text-lg font-bold text-primary-hub leading-tight">
                                {replacing ? 'Atualizar escala programada' : 'Programar nova Escala Diária'}
                            </h2>
                            <p className="text-xs text-secondary-hub mt-0.5">
                                A escala vigente continua valendo até o início. A troca é automática, sem ninguém precisar abrir o sistema.
                            </p>
                        </div>
                    </div>
                    <button type="button" onClick={onClose} disabled={saving} className="p-1.5 rounded-lg text-muted-hub hover:text-primary-hub hover:bg-subtle transition-colors cursor-pointer" title="Fechar (Esc)" aria-label="Fechar">
                        <X className="w-4 h-4" />
                    </button>
                </div>

                <div className="px-5 pb-2 overflow-y-auto space-y-4">
                    <div className="grid grid-cols-2 gap-3">
                        <label className="block">
                            <span className="text-[11px] font-black uppercase tracking-wider text-secondary-hub">Início em</span>
                            <input
                                type="date"
                                value={date}
                                min={minDate}
                                onChange={(e) => onDateChange(e.target.value)}
                                className="mt-1 w-full px-3 py-2 text-sm font-bold bg-surface border border-subtle rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-primary-hub"
                            />
                        </label>
                        <div className="block">
                            <span className="text-[11px] font-black uppercase tracking-wider text-secondary-hub">Horário</span>
                            <div className="mt-1 px-3 py-2 text-sm font-bold bg-subtle border border-subtle rounded-xl text-primary-hub">
                                00:00 <span className="text-[11px] font-semibold text-muted-hub">(Brasília)</span>
                            </div>
                        </div>
                    </div>

                    {dateValid ? (
                        <p className="text-sm text-primary-hub bg-blue-50/70 border border-blue-100 rounded-xl px-3 py-2">
                            A nova escala passa a valer em <strong className="capitalize">{weekdayName(date)}, {isoToBr(date)}</strong> às <strong>00:00</strong>.
                        </p>
                    ) : (
                        <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-xl px-3 py-2 flex items-center gap-2">
                            <AlertTriangle className="w-4 h-4 shrink-0" />
                            Escolha uma data a partir de {isoToBr(minDate)} (amanhã ou depois).
                        </p>
                    )}

                    <div className="rounded-xl border border-subtle bg-subtle/60 p-3">
                        <p className="text-xs font-black uppercase tracking-wider text-secondary-hub mb-2">Em relação à escala vigente</p>
                        <div className="flex flex-wrap gap-2 text-xs font-bold">
                            <span className="px-2.5 py-1 rounded-lg bg-surface border border-subtle text-primary-hub">{total} alocações na nova escala</span>
                            <span className={`px-2.5 py-1 rounded-lg border ${diff.people ? 'bg-amber-50 border-amber-200 text-amber-800' : 'bg-emerald-50 border-emerald-200 text-emerald-800'}`}>
                                {diff.people ? `${diff.people} ${diff.people === 1 ? 'pessoa muda' : 'pessoas mudam'} de posto ou dia` : 'Idêntica à escala vigente'}
                            </span>
                            {diff.added > 0 && <span className="px-2.5 py-1 rounded-lg bg-surface border border-subtle text-secondary-hub">{diff.added} entram na escala</span>}
                            {diff.removed > 0 && <span className="px-2.5 py-1 rounded-lg bg-surface border border-subtle text-secondary-hub">{diff.removed} saem da escala</span>}
                        </div>
                        {diff.changes.length > 0 && (
                            <ul className="mt-3 space-y-1.5 max-h-48 overflow-y-auto pr-1 text-xs">
                                {diff.changes.map((c) => (
                                    <li key={c.id} className="bg-surface border border-subtle rounded-lg px-2.5 py-1.5">
                                        <span className="font-bold text-primary-hub">{c.name}</span>
                                        <span className="text-muted-hub">
                                            {' · '}
                                            {c.days.map((d) => (
                                                <span key={d.day} className="inline-flex items-center gap-1 mr-2 whitespace-nowrap">
                                                    {DAY_LABELS[d.day].slice(0, 3)}: {d.from ? ROLE_LABELS[d.from] : '—'} <ArrowRight className="w-3 h-3" /> {d.to ? ROLE_LABELS[d.to] : '—'}
                                                </span>
                                            ))}
                                        </span>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </div>

                    {total === 0 && (
                        <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-xl px-3 py-2 flex items-center gap-2">
                            <AlertTriangle className="w-4 h-4 shrink-0" /> A escala está vazia. Importe o arquivo ou arraste os colaboradores antes de programar.
                        </p>
                    )}
                </div>

                <div className="p-4 border-t border-subtle bg-subtle/50 flex items-center justify-end gap-2">
                    <button type="button" onClick={onClose} disabled={saving} className="px-4 py-2 rounded-xl text-xs font-bold bg-surface border border-subtle text-secondary-hub hover:text-primary-hub cursor-pointer">
                        Cancelar
                    </button>
                    <button
                        type="button"
                        onClick={onConfirm}
                        disabled={!canConfirm}
                        className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 shadow-xs transition-all ${canConfirm ? 'bg-blue-600 hover:bg-blue-700 text-white cursor-pointer' : 'bg-subtle text-muted-hub border border-subtle cursor-not-allowed'}`}
                    >
                        {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CalendarClock className="w-3.5 h-3.5" />}
                        {saving ? 'Programando...' : replacing ? 'Atualizar programação' : 'Programar escala'}
                    </button>
                </div>
            </div>
        </div>
    );
}
