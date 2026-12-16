import React, { useMemo } from 'react';
import { CalendarRange, Clock, Utensils, HelpCircle, Coffee } from 'lucide-react';
import { Modal } from '../ui';
import { cn } from '../../utils/cn';
import {
    CYCLE_START, CYCLE_DAYS, ROTATION_ANCHOR, personWeeks, addDaysIso, upcomingRestDays, countDays, isoToBr, weekdayOfIso, rotationWeekOf, ROTATION_WEEKS
} from '../../utils/schedule5x2Cycle';
import { SCHEDULE_CHAT_ENABLED, openScheduleChat } from '../../utils/scheduleChat';

const HEADERS = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'];
const WEEKDAYS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
const CELL = {
    T: { text: 'Trabalha', cls: 'bg-canvas text-secondary-hub border-subtle' },
    F: { text: 'Folga', cls: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/40 font-bold' },
    H: { text: 'Feriado', cls: 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/40 font-bold' },
    '?': { text: '—', cls: 'bg-subtle text-muted-hub border-subtle' }
};

const shortDate = (iso) => `${isoToBr(iso).slice(0, 5)} · ${WEEKDAYS[weekdayOfIso(iso)].slice(0, 3)}`;

/**
 * "Minha escala 5x2": o ciclo completo (16/12/2026 a 28/02/2027) só do colaborador, semana a semana,
 * com turno, horário e almoço. Somente leitura; vem do documento `schedule_5x2/cycle`.
 */
export default function MyScale5x2Modal({ isOpen, onClose, cycle, assignment, todayIso, userName, legacyDays = {} }) {
    const startDate = cycle?.startDate || CYCLE_START;
    const dayCount = cycle?.dayCount || CYCLE_DAYS;
    const current = useMemo(() => rotationWeekOf(todayIso), [todayIso]);
    // Mostra as 3 semanas do ciclo em andamento (da Semana 1 em diante), com as datas reais, inclusive feriados
    const blockStart = current ? addDaysIso(current.from, -(current.number - 1) * 7) : ROTATION_ANCHOR;
    const blockEnd = addDaysIso(blockStart, ROTATION_WEEKS * 7 - 1);
    const weeks = useMemo(() => (assignment
        ? personWeeks(assignment, startDate, dayCount)
            .filter((w) => w.dates[w.dates.length - 1] >= blockStart && w.dates[0] <= blockEnd)
            .map((w) => {
                // A semana parcial (começa na quarta, 16/12) completa com segunda e terça, que vêm da escala antiga
                const missing = (weekdayOfIso(w.dates[0]) + 6) % 7;
                const before = Array.from({ length: missing }, (_, i) => {
                    const iso = addDaysIso(w.dates[0], i - missing);
                    return { iso, code: legacyDays[iso] || '?' };
                });
                return { ...w, before, rotation: rotationWeekOf(w.dates[0])?.number || w.number };
            })
        : []), [assignment, startDate, dayCount, blockStart, blockEnd, legacyDays]);
    const upcoming = useMemo(() => upcomingRestDays(assignment, startDate, todayIso, 4), [assignment, startDate, todayIso]);
    const totals = useMemo(() => countDays(weeks.map((w) => w.before.map((b) => b.code).join('') + w.codes.join('')).join('')), [weeks]);

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            size="xl"
            title="Minha escala 5x2"
            description={`${userName || 'Colaborador'} · ciclo de ${ROTATION_WEEKS} semanas em andamento (${isoToBr(blockStart).slice(0, 5)} a ${isoToBr(blockEnd).slice(0, 5)})`}
            footer={(
                <div className="flex items-center justify-between gap-3 w-full">
                    {SCHEDULE_CHAT_ENABLED ? (
                        <button type="button" onClick={() => { onClose(); openScheduleChat(); }} className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-600 dark:text-emerald-400 hover:underline cursor-pointer">
                            <HelpCircle className="w-4 h-4" aria-hidden="true" /> Tirar uma dúvida sobre a escala
                        </button>
                    ) : <span />}
                    <button type="button" onClick={onClose} className="px-4 py-2 rounded-xl text-xs font-bold border border-subtle text-primary-hub hover:bg-subtle cursor-pointer">Fechar</button>
                </div>
            )}
        >
            {!assignment ? (
                <div className="py-10 text-center text-sm text-muted-hub space-y-1">
                    <CalendarRange className="w-8 h-8 mx-auto text-muted-hub" aria-hidden="true" />
                    <p className="font-semibold text-secondary-hub">Sua escala 5x2 ainda não foi lançada.</p>
                    <p className="text-xs">Quando a gestão publicar o ciclo, ele aparece aqui.</p>
                </div>
            ) : (
                <div className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                        <div className="rounded-xl border border-subtle bg-canvas px-3 py-2.5">
                            <p className="text-[10px] font-bold uppercase tracking-wider text-muted-hub flex items-center gap-1"><Clock className="w-3 h-3" aria-hidden="true" /> Turno</p>
                            <p className="text-sm font-bold text-primary-hub">{assignment.shift || '—'}</p>
                            <p className="text-xs text-secondary-hub">{assignment.hours || ''}</p>
                        </div>
                        <div className="rounded-xl border border-subtle bg-canvas px-3 py-2.5">
                            <p className="text-[10px] font-bold uppercase tracking-wider text-muted-hub flex items-center gap-1"><Utensils className="w-3 h-3" aria-hidden="true" /> Almoço</p>
                            <p className="text-sm font-bold text-primary-hub">{assignment.lunch || '—'}</p>
                            <p className="text-xs text-secondary-hub">{assignment.group ? `Grupo de domingo ${assignment.group}` : ''}</p>
                        </div>
                        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/5 px-3 py-2.5">
                            <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400 flex items-center gap-1"><Coffee className="w-3 h-3" aria-hidden="true" /> Próximas folgas</p>
                            {upcoming.length === 0
                                ? <p className="text-sm font-bold text-primary-hub">Nenhuma até o fim do ciclo</p>
                                : <p className="text-sm font-bold text-primary-hub">{upcoming.map((d) => shortDate(d.iso)).join(' · ')}</p>}
                            <p className="text-xs text-secondary-hub">{totals.off} folga(s) e {totals.holiday} feriado(s) neste ciclo de 3 semanas</p>
                        </div>
                    </div>

                    {current && (
                        <div className="rounded-xl border border-sky-500/40 bg-sky-500/10 px-3 py-2.5 flex flex-wrap items-center gap-x-3 gap-y-1" role="status">
                            <span className="inline-flex items-center rounded-lg bg-sky-600 text-white text-xs font-black px-2.5 py-1">Semana {current.number} de {ROTATION_WEEKS}</span>
                            <span className="text-xs font-semibold text-primary-hub">Você está na {current.number}ª semana do ciclo ({isoToBr(current.from).slice(0, 5)} a {isoToBr(current.to).slice(0, 5)}).</span>
                            <span className="text-[11px] text-secondary-hub">O ciclo de {ROTATION_WEEKS} semanas recomeça na Semana 1 em {isoToBr(current.restartsOn).slice(0, 5)}{current.number === ROTATION_WEEKS ? ' (semana que vem)' : ''}.</span>
                        </div>
                    )}

                    {assignment.note && <p className="text-xs text-secondary-hub rounded-xl border border-subtle bg-subtle/50 px-3 py-2">{assignment.note}</p>}

                    <div className="overflow-x-auto">
                        <table className="w-full min-w-[34rem] border-separate border-spacing-1 text-center" aria-label="Minha escala por semana">
                            <thead>
                                <tr>
                                    <th className="text-left text-[10px] font-bold uppercase tracking-wider text-muted-hub pl-1 w-28">Semana</th>
                                    {HEADERS.map((h) => <th key={h} className="text-[10px] font-bold uppercase tracking-wider text-muted-hub">{h}</th>)}
                                </tr>
                            </thead>
                            <tbody>
                                {weeks.map((w) => {
                                    return (
                                        <tr key={w.number} className={cn(w.dates.includes(todayIso) && 'bg-sky-500/5')}>
                                            <th scope="row" className="text-left pl-1 align-middle">
                                                <span className="block text-xs font-bold text-primary-hub">Semana {w.rotation}{w.dates.includes(todayIso) && <span className="ml-1 rounded bg-sky-600 text-white text-[9px] font-black px-1 py-0.5 align-middle">ATUAL</span>}</span>
                                                <span className="block text-[10px] font-medium text-muted-hub">{isoToBr(w.dates[0]).slice(0, 5)} a {isoToBr(w.dates[w.dates.length - 1]).slice(0, 5)}</span>
                                            </th>
                                            {[...w.before.map((b) => [b.iso, b.code]), ...w.dates.map((iso, k) => [iso, w.codes[k]])].map(([iso, code]) => {
                                                const cell = CELL[code] || CELL['?'];
                                                return (
                                                    <td
                                                        key={iso}
                                                        title={`${WEEKDAYS[weekdayOfIso(iso)]}, ${isoToBr(iso)}: ${cell.text}`}
                                                        className={cn('rounded-lg border px-1 py-1.5 align-middle', cell.cls, iso === todayIso && 'ring-2 ring-rose-500')}
                                                    >
                                                        <span className="block text-xs leading-none">{isoToBr(iso).slice(0, 2)}</span>
                                                        <span className="block text-[9px] leading-tight mt-0.5">{cell.text}</span>
                                                    </td>
                                                );
                                            })}
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                    <p className="text-[11px] text-muted-hub">O dia de hoje aparece com contorno vermelho. As 3 semanas se repetem em sequência e as datas já trazem feriados e ajustes.</p>
                </div>
            )}
        </Modal>
    );
}
