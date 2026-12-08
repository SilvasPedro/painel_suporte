import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Loader2, Save, Upload, Info, AlertCircle, CheckCircle2, ChevronLeft, ChevronRight } from 'lucide-react';
import { doc, setDoc } from 'firebase/firestore';
import { db } from '../services/firebase';
import { isViewerOnly } from '../services/rbac';
import { subscribeSharedCollection, subscribeSharedDocument } from '../services/dataCache';
import { useNotification } from '../context/NotificationContext';
import { SCHEDULE_5X2_COLLECTION } from '../utils/schedule5x2';
import {
    SCHEDULE_5X2_CYCLE_DOC, CYCLE_WEEKS, groupWeeks, isoToBr, weekdayOfIso, parseCycleCsv,
    matchCollaborators, buildCycleDoc, countDays, weeksOutOfPattern, buildCycleDates
} from '../utils/schedule5x2Cycle';

const WEEKDAY_SHORT = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

const CELL = {
    T: { text: 'Trab.', cls: 'bg-canvas text-secondary-hub border-subtle' },
    F: { text: 'Folga', cls: 'bg-rose-100 text-rose-700 border-rose-300' },
    H: { text: 'Feriado', cls: 'bg-amber-100 text-amber-700 border-amber-300' }
};

/**
 * Ciclo de 11 semanas da Escala 5x2 (16/12/2026 a 28/02/2027): importa o CSV exportado da planilha
 * (um status por colaborador e por dia) e grava em `schedule_5x2/cycle`.
 */
export default function Schedule5x2Cycle({ readOnly = false }) {
    const { showToast } = useNotification();
    const fileRef = useRef(null);
    const [collaborators, setCollaborators] = useState([]);
    const [saved, setSaved] = useState(null);       // documento gravado
    const [draft, setDraft] = useState(null);       // { dates, rows, errors, fileName } vindo do CSV
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [weekIndex, setWeekIndex] = useState(0);

    useEffect(() => {
        const unsub = subscribeSharedCollection('collaborators', (items) => {
            setCollaborators(items
                .filter((c) => c.active !== false && String(c.status || '').toLowerCase() !== 'inativo' && !isViewerOnly(c))
                .map((c) => ({ id: c.id || c.firestoreId || c.uid, name: c.name || c.email?.split('@')[0] || 'Colaborador' }))
                .sort((a, b) => a.name.localeCompare(b.name)));
        });
        return () => unsub();
    }, []);

    useEffect(() => {
        let mounted = true;
        const unsub = subscribeSharedDocument(SCHEDULE_5X2_COLLECTION, SCHEDULE_5X2_CYCLE_DOC, (data) => {
            if (!mounted) return;
            setSaved(data && data.assignments ? data : null);
            setLoading(false);
        });
        const timer = setTimeout(() => { if (mounted) setLoading(false); }, 1200);
        return () => { mounted = false; clearTimeout(timer); unsub(); };
    }, []);

    // O que a tabela mostra: o CSV recém-lido (rascunho) ou o ciclo já gravado
    const view = useMemo(() => {
        if (draft && draft.errors.length === 0) {
            const match = matchCollaborators(draft.rows, collaborators);
            return { source: 'draft', dates: draft.dates, match, items: draft.rows.map((r) => ({ key: r.name, row: r })) };
        }
        if (saved) {
            const dates = buildCycleDates(saved.startDate, saved.dayCount || undefined);
            const items = Object.entries(saved.assignments).map(([id, a]) => ({ key: id, row: a }))
                .sort((a, b) => a.row.name.localeCompare(b.row.name));
            return { source: 'saved', dates, match: null, items };
        }
        return null;
    }, [draft, saved, collaborators]);

    const weeks = useMemo(() => (view ? groupWeeks(view.dates) : []), [view]);
    const week = weeks[Math.min(weekIndex, Math.max(weeks.length - 1, 0))];

    const handleFile = async (event) => {
        const file = event.target.files?.[0];
        event.target.value = '';
        if (!file) return;
        try {
            const parsed = parseCycleCsv(await file.text());
            setDraft({ ...parsed, fileName: file.name });
            setWeekIndex(0);
            if (parsed.errors.length) showToast('O CSV tem problemas. Veja os detalhes na tela.', 'error');
        } catch (err) {
            console.error('Erro ao ler CSV do ciclo 5x2:', err);
            showToast('Não foi possível ler o arquivo CSV.', 'error');
        }
    };

    const handleSave = async () => {
        if (readOnly || !view || view.source !== 'draft') return;
        setSaving(true);
        try {
            const payload = buildCycleDoc(view.dates, view.match.matched);
            // Sem merge: o ciclo novo substitui o anterior por inteiro
            await setDoc(doc(db, SCHEDULE_5X2_COLLECTION, SCHEDULE_5X2_CYCLE_DOC), {
                ...payload,
                sourceFile: draft.fileName || '',
                updatedAt: new Date()
            });
            setDraft(null);
            showToast('Ciclo de 11 semanas salvo com sucesso!', 'success');
        } catch (err) {
            console.error('Erro ao salvar o ciclo 5x2:', err);
            showToast('Erro ao salvar o ciclo de 11 semanas.', 'error');
        } finally {
            setSaving(false);
        }
    };

    const matchedCount = view?.match?.matched.length || 0;
    const canSave = !readOnly && view?.source === 'draft' && matchedCount > 0 && !saving;

    return (
        <div className="flex-1 flex flex-col overflow-hidden">
            <div className="px-4 sm:px-6 pt-4 shrink-0 space-y-3">
                <div className="flex items-start gap-3 rounded-xl border border-sky-200 bg-sky-50 px-4 py-3 text-sky-900" role="note">
                    <Info className="w-5 h-5 mt-0.5 shrink-0 text-sky-600" aria-hidden="true" />
                    <p className="text-sm leading-snug">
                        Ciclo de <strong>{CYCLE_WEEKS} semanas</strong>, de <strong>16/12/2026 a 28/02/2027</strong> (a 1ª semana tem 5 dias; 14 e 15/12 ficam na escala antiga).
                        Importe o CSV <code className="text-xs">escala_5x2_ciclo_11_semanas.csv</code> (colunas de data com Trabalha, Folga ou Feriado) e salve.
                    </p>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="text-xs text-secondary-hub">
                        {view?.source === 'saved' && <>Ciclo salvo: <strong>{Object.keys(saved.assignments).length}</strong> colaboradores</>}
                        {view?.source === 'draft' && <>Prévia de <strong>{draft.fileName}</strong>: <strong className="text-emerald-600 dark:text-emerald-400">{matchedCount}</strong> encontrados no Hubdesk</>}
                        {!view && !draft && 'Nenhum ciclo importado ainda.'}
                    </div>
                    {!readOnly && (
                        <div className="flex items-center gap-2">
                            <input ref={fileRef} type="file" accept=".csv,text/csv" className="hidden" onChange={handleFile} />
                            <button
                                type="button"
                                onClick={() => fileRef.current?.click()}
                                className="px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 border border-subtle bg-surface text-primary-hub hover:border-rose-300 transition-colors cursor-pointer"
                            >
                                <Upload className="w-3.5 h-3.5" /> Importar CSV
                            </button>
                            <button
                                type="button"
                                onClick={handleSave}
                                disabled={!canSave}
                                className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-colors ${canSave ? 'bg-rose-600 hover:bg-rose-500 text-white cursor-pointer' : 'bg-subtle text-muted-hub border border-subtle cursor-default'}`}
                            >
                                {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                                <span>{saving ? 'Salvando...' : 'Salvar ciclo'}</span>
                            </button>
                        </div>
                    )}
                </div>

                {draft?.errors.length > 0 && (
                    <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800" role="alert">
                        <p className="font-bold mb-1 flex items-center gap-1.5"><AlertCircle className="w-4 h-4" /> Não foi possível usar o arquivo</p>
                        <ul className="list-disc pl-5 space-y-0.5">
                            {draft.errors.slice(0, 6).map((e) => <li key={e}>{e}</li>)}
                            {draft.errors.length > 6 && <li>e mais {draft.errors.length - 6} problemas</li>}
                        </ul>
                    </div>
                )}

                {view?.match && (view.match.unmatched.length > 0 || view.match.idle.length > 0) && (
                    <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900" role="status">
                        {view.match.unmatched.length > 0 && (
                            <p><strong>Sem correspondência no Hubdesk (não serão salvos):</strong> {view.match.unmatched.map((r) => r.name).join(', ')}.</p>
                        )}
                        {view.match.idle.length > 0 && (
                            <p><strong>No Hubdesk, mas fora do CSV:</strong> {view.match.idle.map((c) => c.name).join(', ')}.</p>
                        )}
                    </div>
                )}

                {view && week && (
                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            aria-label="Semana anterior"
                            disabled={weekIndex === 0}
                            onClick={() => setWeekIndex((i) => Math.max(0, i - 1))}
                            className="p-1.5 rounded-lg border border-subtle bg-surface text-secondary-hub disabled:opacity-40 cursor-pointer disabled:cursor-default"
                        ><ChevronLeft className="w-4 h-4" /></button>
                        <select
                            aria-label="Semana do ciclo"
                            value={weekIndex}
                            onChange={(e) => setWeekIndex(Number(e.target.value))}
                            className="px-3 py-1.5 bg-surface border border-subtle rounded-lg text-xs text-primary-hub font-semibold outline-none focus:border-rose-500"
                        >
                            {weeks.map((w, i) => <option key={w.number} value={i}>{w.label}</option>)}
                        </select>
                        <button
                            type="button"
                            aria-label="Próxima semana"
                            disabled={weekIndex >= weeks.length - 1}
                            onClick={() => setWeekIndex((i) => Math.min(weeks.length - 1, i + 1))}
                            className="p-1.5 rounded-lg border border-subtle bg-surface text-secondary-hub disabled:opacity-40 cursor-pointer disabled:cursor-default"
                        ><ChevronRight className="w-4 h-4" /></button>
                    </div>
                )}
            </div>

            <div className="flex-1 overflow-auto px-4 sm:px-6 py-4">
                {loading ? (
                    <div className="flex items-center justify-center gap-2 py-16 text-xs font-bold text-secondary-hub">
                        <Loader2 className="w-4 h-4 animate-spin" /> Carregando ciclo...
                    </div>
                ) : !view || !week ? (
                    <p className="text-center text-xs text-muted-hub py-16">Importe o CSV do ciclo para visualizar a escala.</p>
                ) : (
                    <div className="bg-surface rounded-2xl border border-subtle overflow-x-auto">
                        <table className="w-full text-xs">
                            <thead>
                                <tr className="border-b border-subtle text-left text-muted-hub uppercase tracking-wider">
                                    <th scope="col" className="px-4 py-3 font-bold">Colaborador</th>
                                    {week.dates.map((iso) => (
                                        <th key={iso} scope="col" className="px-2 py-3 font-bold text-center whitespace-nowrap">
                                            {WEEKDAY_SHORT[weekdayOfIso(iso)]} <span className="block font-medium normal-case">{isoToBr(iso).slice(0, 5)}</span>
                                        </th>
                                    ))}
                                    <th scope="col" className="px-4 py-3 font-bold">Ciclo</th>
                                </tr>
                            </thead>
                            <tbody>
                                {view.items.map(({ key, row }) => {
                                    const counts = countDays(row.days);
                                    const odd = weeksOutOfPattern(row.days, view.dates);
                                    const unmatched = view.match?.unmatched.includes(row);
                                    return (
                                        <tr key={key} className={`border-b border-subtle last:border-0 hover:bg-subtle/50 ${unmatched ? 'opacity-60' : ''}`}>
                                            <td className="px-4 py-2.5">
                                                <p className="font-bold text-primary-hub">{row.name}</p>
                                                {(row.shift || row.hours) && <p className="text-[11px] text-muted-hub">{[row.shift, row.hours].filter(Boolean).join(' · ')}</p>}
                                                {row.note && <p className="text-[11px] text-amber-600 dark:text-amber-400">{row.note}</p>}
                                            </td>
                                            {week.dates.map((iso, i) => {
                                                const cell = CELL[row.days[week.from + i]] || CELL.T;
                                                return (
                                                    <td key={iso} className="px-1.5 py-2 text-center">
                                                        <span className={`block min-w-[3.25rem] px-2 py-1.5 rounded-lg border text-[11px] font-bold ${cell.cls}`}>{cell.text}</span>
                                                    </td>
                                                );
                                            })}
                                            <td className="px-4 py-2.5 whitespace-nowrap text-[11px] text-secondary-hub">
                                                {counts.work} trab. · {counts.off} folgas{counts.holiday ? ` · ${counts.holiday} feriado` : ''}
                                                {odd.length > 0 && (
                                                    <span className="ml-2 inline-flex items-center gap-1 text-amber-600 dark:text-amber-400" title={`Semanas com menos de 2 descansos: ${odd.join(', ')}`}>
                                                        <AlertCircle className="w-3.5 h-3.5" aria-hidden="true" /> sem. {odd.join(', ')}
                                                    </span>
                                                )}
                                                {!odd.length && <CheckCircle2 className="inline w-3.5 h-3.5 ml-2 text-emerald-600 dark:text-emerald-400" aria-label="Todas as semanas com 2 descansos" />}
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </div>
    );
}
