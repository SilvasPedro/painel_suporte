import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Loader2, Save, AlertCircle, ChevronLeft, ChevronRight, X, Search, Download } from 'lucide-react';
import { doc, setDoc } from 'firebase/firestore';
import { db } from '../services/firebase';
import { isViewerOnly } from '../services/rbac';
import { subscribeSharedCollection, subscribeSharedDocument } from '../services/dataCache';
import { useNotification } from '../context/NotificationContext';
import { SCHEDULE_5X2_COLLECTION } from '../utils/schedule5x2';
import {
    SCHEDULE_5X2_CYCLE_DOC, groupWeeks, isoToBr, weekdayOfIso, parseCycleCsv, matchCollaborators,
    buildCycleDoc, countDays, buildCycleDates, weekRestCount, classifyRest, toggleDayCode,
    compareByName, diffCycle, statusLabel, normalizeName, weeksOutOfPattern, buildRotationTemplateCsv, visibleDayCount
} from '../utils/schedule5x2Cycle';

const WEEKDAY_SHORT = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', ];

const CELL = {
    T: { text: 'Trab.', cls: 'bg-canvas text-secondary-hub border-subtle' },
    F: { text: 'Folga', cls: 'bg-rose-100 text-rose-700 border-rose-300' },
    H: { text: 'Feriado', cls: 'bg-amber-100 text-amber-700 border-amber-300' }
};

// Cartões por semana: quantas pessoas têm 2 folgas, 1 folga, nenhuma ou 3 ou mais
const CARDS = [
    { id: 'two', title: '2 folgas', hint: 'Semana completa', tone: 'border-emerald-300 bg-emerald-50 text-emerald-800', ring: 'ring-emerald-500' },
    { id: 'one', title: 'Só 1 folga', hint: 'Precisa de ajuste', tone: 'border-amber-300 bg-amber-50 text-amber-800', ring: 'ring-amber-500' },
    { id: 'zero', title: 'Sem folga', hint: 'Precisa de ajuste', tone: 'border-rose-300 bg-rose-50 text-rose-800', ring: 'ring-rose-500' },
    { id: 'many', title: '3 ou mais folgas', hint: 'Confira', tone: 'border-sky-300 bg-sky-50 text-sky-800', ring: 'ring-sky-500' }
];

/** Logo do Excel (quadrado verde com X). */
function ExcelIcon({ className = 'w-4 h-4' }) {
    return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
            <rect x="2" y="2" width="20" height="20" rx="3.5" fill="#107C41" />
            <path d="M7.8 7.8l8.4 8.4M16.2 7.8l-8.4 8.4" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
    );
}

/**
 * Escala 5x2 (16/12/2026 a 28/02/2027): importa o CSV em rodízio de 3 semanas (Semana 1, 2 e 3 repetidas)
 * ou o CSV por data (um status por colaborador e por dia), permite ajustar as folgas na própria tela e grava em `schedule_5x2/cycle`.
 */
export default function Schedule5x2Cycle({ readOnly = false }) {
    const { showToast } = useNotification();
    const fileRef = useRef(null);
    const [collaborators, setCollaborators] = useState([]);
    const [saved, setSaved] = useState(null);       // documento gravado
    const [draft, setDraft] = useState(null);       // { dates, rows, errors, fileName } vindo do CSV
    const [edits, setEdits] = useState({});         // chave da linha -> matriz de dias ajustada
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [weekIndex, setWeekIndex] = useState(0);
    const [filter, setFilter] = useState(null);     // 'two' | 'one' | 'zero' | 'many' | null
    const [query, setQuery] = useState('');         // busca por nome, cargo, turno, grupo...
    const [viewMode, setViewMode] = useState('week'); // 'week' | 'cycle' (ciclo completo)
    const [dateIso, setDateIso] = useState('');     // data escolhida para consulta
    const [dayStatus, setDayStatus] = useState(''); // '' | 'off' | 'work' (na data escolhida)
    const [onlyOut, setOnlyOut] = useState(false);  // ciclo completo: só quem tem semana fora do padrão
    const [sortDesc, setSortDesc] = useState(false);

    useEffect(() => {
        const unsub = subscribeSharedCollection('collaborators', (items) => {
            setCollaborators(items
                .filter((c) => c.active !== false && String(c.status || '').toLowerCase() !== 'inativo' && !isViewerOnly(c))
                .map((c) => ({ id: c.id || c.firestoreId || c.uid, name: c.name || c.email?.split('@')[0] || 'Colaborador' }))
                .sort((a, b) => compareByName(a.name, b.name)));
        });
        return () => unsub();
    }, []);

    useEffect(() => {
        let mounted = true;
        const unsub = subscribeSharedDocument(SCHEDULE_5X2_COLLECTION, SCHEDULE_5X2_CYCLE_DOC, (data) => {
            if (!mounted) return;
            setSaved(data && data.assignments ? data : null);
            setEdits({});
            setLoading(false);
        });
        const timer = setTimeout(() => { if (mounted) setLoading(false); }, 1200);
        return () => { mounted = false; clearTimeout(timer); unsub(); };
    }, []);

    // Base da tabela: o CSV recém-lido (rascunho) ou o ciclo já gravado
    const base = useMemo(() => {
        if (draft && draft.errors.length === 0) {
            const match = matchCollaborators(draft.rows, collaborators);
            const ids = new Map(match.matched.map((m) => [m.row, m.id]));
            const items = draft.rows.map((r) => ({ key: r.name, id: ids.get(r) || null, row: r }))
                .sort((a, b) => compareByName(a.row.name, b.row.name));
            return { source: 'draft', dates: draft.dates, match, items };
        }
        if (saved) {
            const dates = buildCycleDates(saved.startDate, saved.dayCount || undefined);
            const items = Object.entries(saved.assignments).map(([id, a]) => ({ key: id, id, row: a }))
                .sort((a, b) => compareByName(a.row.name, b.row.name));
            return { source: 'saved', dates, match: null, items };
        }
        return null;
    }, [draft, saved, collaborators]);

    // Linhas já com os ajustes feitos na tela
    const items = useMemo(
        () => (base ? base.items.map((it) => ({ ...it, days: edits[it.key] ?? it.row.days })) : []),
        [base, edits]
    );

    // Comparação do CSV importado com o ciclo que está salvo (só no modo prévia)
    const diff = useMemo(
        () => (base?.source === 'draft' && saved ? diffCycle(saved, base.dates, base.items.map((it) => ({ id: it.id, row: it.row }))) : null),
        [base, saved]
    );

    // Só as semanas 1 a 3 aparecem; o restante do ciclo segue gravado, mas oculto
    const visibleDates = useMemo(() => (base ? base.dates.slice(0, visibleDayCount(base.dates)) : []), [base]);
    const weeks = useMemo(() => groupWeeks(visibleDates), [visibleDates]);
    const week = weeks[Math.min(weekIndex, Math.max(weeks.length - 1, 0))];

    // Contagem da semana selecionada: atualiza a cada ajuste de folga
    const buckets = useMemo(() => {
        const map = { two: [], one: [], zero: [], many: [] };
        if (week) items.forEach((it) => map[classifyRest(weekRestCount(it.days, week))].push(it.key));
        return map;
    }, [items, week]);

    const dayIdx = base && dateIso ? visibleDates.indexOf(dateIso) : -1;

    const visibleItems = useMemo(() => {
        const q = normalizeName(query);
        let list = items.filter((it) => {
            if (viewMode === 'week' && filter && !buckets[filter].includes(it.key)) return false;
            if (viewMode === 'cycle' && onlyOut && base && weeksOutOfPattern(it.days, visibleDates).length === 0) return false;
            if (q) {
                const hay = normalizeName([it.row.name, it.row.role, it.row.shift, it.row.hours, it.row.group, it.row.note].filter(Boolean).join(' '));
                if (!q.split(' ').every((part) => hay.includes(part))) return false;
            }
            if (dayStatus && dayIdx >= 0) {
                const code = it.days[dayIdx];
                if (dayStatus === 'off' ? code === 'T' : code !== 'T') return false;
            }
            return true;
        });
        list = [...list].sort((a, b) => compareByName(a.row.name, b.row.name));
        return sortDesc ? list.reverse() : list;
    }, [items, filter, buckets, query, viewMode, onlyOut, dayStatus, dayIdx, sortDesc, base, visibleDates]);

    const hasActiveFilters = Boolean(query.trim() || filter || dateIso || dayStatus || onlyOut);
    const clearAllFilters = () => { setQuery(''); setFilter(null); setDateIso(''); setDayStatus(''); setOnlyOut(false); };

    // Colunas exibidas: a semana selecionada ou o ciclo inteiro
    const columns = useMemo(() => {
        if (!base) return [];
        if (viewMode === 'cycle') return visibleDates.map((iso, index) => ({ iso, index }));
        return week ? week.dates.map((iso, i) => ({ iso, index: week.from + i })) : [];
    }, [base, viewMode, week, visibleDates]);

    // Quantas pessoas (entre as listadas) estão de folga/feriado em cada dia
    const restPerDay = useMemo(
        () => columns.map((c) => visibleItems.filter((it) => it.days[c.index] !== 'T').length),
        [columns, visibleItems]
    );

    const handleDateChange = (value) => {
        setDateIso(value);
        if (!value || !base) { setDayStatus(''); return; }
        const idx = visibleDates.indexOf(value);
        if (idx >= 0) {
            const w = weeks.findIndex((x) => idx >= x.from && idx < x.from + x.dates.length);
            if (w >= 0) setWeekIndex(w);
        }
    };

    const dirty = Object.keys(edits).some((key) => {
        const it = base?.items.find((i) => i.key === key);
        return it && edits[key] !== it.row.days;
    });
    const matchedCount = base?.match?.matched.length || 0;
    const canSave = !readOnly && !saving && !!base && (base.source === 'draft' ? matchedCount > 0 : dirty);

    const handleDownloadTemplate = () => {
        const blob = new Blob([buildRotationTemplateCsv(collaborators.map((c) => c.name))], { type: 'text/csv;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'escala_5x2_modelo_3_semanas.csv';
        a.click();
        URL.revokeObjectURL(url);
    };

    const handleFile = async (event) => {
        const file = event.target.files?.[0];
        event.target.value = '';
        if (!file) return;
        try {
            const parsed = parseCycleCsv(await file.text());
            setDraft({ ...parsed, fileName: file.name });
            setEdits({});
            setWeekIndex(0);
            setFilter(null);
            if (parsed.errors.length) showToast('O CSV tem problemas. Veja os detalhes na tela.', 'error');
        } catch (err) {
            console.error('Erro ao ler CSV do ciclo 5x2:', err);
            showToast('Não foi possível ler o arquivo CSV.', 'error');
        }
    };

    const toggleDay = (item, dayIndex) => {
        if (readOnly) return;
        const next = toggleDayCode(item.days, dayIndex);
        if (next === item.days) return;
        setEdits((prev) => ({ ...prev, [item.key]: next }));
    };

    const handleSave = async () => {
        if (!canSave) return;
        setSaving(true);
        try {
            const matched = base.source === 'draft'
                ? items.filter((it) => it.id).map((it) => ({ id: it.id, row: { ...it.row, days: it.days } }))
                : items.map((it) => ({ id: it.id, row: { ...it.row, days: it.days } }));
            const payload = buildCycleDoc(base.dates, matched);
            // Sem merge: o ciclo novo substitui o anterior por inteiro
            await setDoc(doc(db, SCHEDULE_5X2_COLLECTION, SCHEDULE_5X2_CYCLE_DOC), {
                ...payload,
                sourceFile: draft?.fileName || saved?.sourceFile || '',
                updatedAt: new Date()
            });
            setDraft(null);
            setEdits({});
            showToast('Escala 5x2 salva com sucesso!', 'success');
        } catch (err) {
            console.error('Erro ao salvar o ciclo 5x2:', err);
            showToast('Erro ao salvar a escala 5x2.', 'error');
        } finally {
            setSaving(false);
        }
    };

    const goToWeek = (index) => { setWeekIndex(index); };

    return (
        <div className="flex-1 flex flex-col overflow-hidden">
            <div className="px-4 sm:px-6 pt-4 shrink-0 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="text-xs text-secondary-hub">
                        {base?.source === 'saved' && <>Escala salva: <strong>{items.length}</strong> colaboradores · Semanas 1 a 3 ({isoToBr(visibleDates[0])} a {isoToBr(visibleDates[visibleDates.length - 1])})</>}
                        {base?.source === 'draft' && <>Prévia de <strong>{draft.fileName}</strong>{draft.rotation ? ' (rodízio de 3 semanas repetido de 16/12 a 28/02)' : ''}: <strong className="text-emerald-600 dark:text-emerald-400">{matchedCount}</strong> encontrados no Hubdesk</>}
                        {!base && 'Nenhuma escala importada ainda. Baixe o modelo de 3 semanas, preencha e importe.'}
                    </div>
                    {!readOnly && (
                        <div className="flex items-center gap-2">
                            <button
                                type="button"
                                onClick={handleDownloadTemplate}
                                title="Baixa o CSV com os colaboradores e as colunas Semana 1, 2 e 3 (Seg a Dom) para preencher com Trabalha ou Folga"
                                className="px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 border border-subtle bg-surface text-primary-hub hover:border-sky-400 transition-colors cursor-pointer"
                            >
                                <Download className="w-3.5 h-3.5" /> Modelo 3 semanas
                            </button>
                            <input ref={fileRef} type="file" accept=".csv,text/csv" className="hidden" onChange={handleFile} />
                            <button
                                type="button"
                                onClick={() => fileRef.current?.click()}
                                className="px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 border border-subtle bg-surface text-primary-hub hover:border-emerald-400 transition-colors cursor-pointer"
                            >
                                <ExcelIcon /> Importar CSV
                            </button>
                            <button
                                type="button"
                                onClick={handleSave}
                                disabled={!canSave}
                                className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-colors ${canSave ? 'bg-rose-600 hover:bg-rose-500 text-white cursor-pointer' : 'bg-subtle text-muted-hub border border-subtle cursor-default'}`}
                            >
                                {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                                <span>{saving ? 'Salvando...' : canSave ? 'Salvar ciclo' : 'Salvo'}</span>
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

                {diff && (diff.identical ? (
                    <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-900" role="status">
                        <strong>Nenhuma alteração</strong> em relação ao ciclo salvo: folgas, colaboradores e período idênticos.
                    </div>
                ) : (
                    <details open className="rounded-xl border border-sky-200 bg-sky-50 px-4 py-3 text-xs text-sky-900" role="status">
                        <summary className="cursor-pointer font-bold">
                            Alterações em relação ao ciclo salvo: {diff.changed.length} colaborador(es) com folgas diferentes
                            {diff.added.length > 0 && ` · ${diff.added.length} novo(s)`}
                            {diff.removed.length > 0 && ` · ${diff.removed.length} fora do CSV`}
                        </summary>
                        <div className="mt-2 space-y-2">
                            {diff.periodChanged && <p>O período do ciclo mudou (antes {isoToBr(saved.startDate)} a {isoToBr(saved.endDate)}).</p>}
                            {diff.added.length > 0 && <p><strong>Entram no ciclo:</strong> {diff.added.join(', ')}.</p>}
                            {diff.removed.length > 0 && <p><strong>Saem do ciclo (estão salvos, mas não vieram no CSV):</strong> {diff.removed.join(', ')}.</p>}
                            {diff.changed.length > 0 && (
                                <ul className="space-y-1 max-h-56 overflow-y-auto pr-1">
                                    {diff.changed.map((c) => (
                                        <li key={c.id}>
                                            <strong>{c.name}</strong> ({c.days.length} dia{c.days.length > 1 ? 's' : ''}):{' '}
                                            {c.days.map((d) => `${isoToBr(d.iso).slice(0, 5)} ${statusLabel(d.from)} → ${statusLabel(d.to)}`).join(' · ')}
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </div>
                    </details>
                ))}

                {base?.match && (base.match.unmatched.length > 0 || base.match.idle.length > 0) && (
                    <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900" role="status">
                        {base.match.unmatched.length > 0 && (
                            <p><strong>Sem correspondência no Hubdesk (não serão salvos):</strong> {base.match.unmatched.map((r) => r.name).join(', ')}.</p>
                        )}
                        {base.match.idle.length > 0 && (
                            <p><strong>No Hubdesk, mas fora do CSV:</strong> {base.match.idle.map((c) => c.name).join(', ')}.</p>
                        )}
                    </div>
                )}

                {base && week && (
                    <div className="flex flex-wrap items-center gap-2" role="search">
                        <div className="relative flex-1 min-w-[14rem] max-w-md">
                            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-muted-hub pointer-events-none" />
                            <input
                                type="search"
                                value={query}
                                onChange={(e) => setQuery(e.target.value)}
                                placeholder="Buscar por nome, cargo, turno ou grupo..."
                                aria-label="Buscar colaborador"
                                className="w-full pl-8 pr-3 py-2 bg-surface border border-subtle rounded-xl text-xs text-primary-hub outline-none focus:border-rose-500"
                            />
                        </div>
                        <label className="flex items-center gap-1.5 text-[11px] font-bold text-secondary-hub">
                            Data
                            <input
                                type="date"
                                value={dateIso}
                                min={visibleDates[0]}
                                max={visibleDates[visibleDates.length - 1]}
                                onChange={(e) => handleDateChange(e.target.value)}
                                aria-label="Consultar uma data"
                                className="px-2 py-1.5 bg-surface border border-subtle rounded-lg text-xs text-primary-hub font-semibold outline-none focus:border-rose-500"
                            />
                        </label>
                        {dateIso && dayIdx >= 0 && (
                            <select
                                value={dayStatus}
                                onChange={(e) => setDayStatus(e.target.value)}
                                aria-label="Situação na data escolhida"
                                className="px-2 py-1.5 bg-surface border border-subtle rounded-lg text-xs text-primary-hub font-semibold outline-none focus:border-rose-500"
                            >
                                <option value="">Todos em {isoToBr(dateIso).slice(0, 5)}</option>
                                <option value="off">De folga / feriado</option>
                                <option value="work">Trabalhando</option>
                            </select>
                        )}
                        {dateIso && dayIdx < 0 && <span className="text-[11px] text-rose-600">Data fora do ciclo.</span>}
                        <button
                            type="button"
                            onClick={() => setSortDesc((v) => !v)}
                            className="px-3 py-2 rounded-xl text-[11px] font-bold border border-subtle bg-surface text-secondary-hub hover:border-rose-400 cursor-pointer"
                            title="Inverter a ordem alfabética"
                        >{sortDesc ? 'Z → A' : 'A → Z'}</button>
                        <div className="flex rounded-xl border border-subtle overflow-hidden text-[11px] font-bold" role="group" aria-label="Modo de visualização">
                            {[['week', 'Por semana'], ['cycle', 'Ciclo completo']].map(([mode, label]) => (
                                <button
                                    key={mode}
                                    type="button"
                                    aria-pressed={viewMode === mode}
                                    onClick={() => setViewMode(mode)}
                                    className={`px-3 py-2 cursor-pointer transition-colors ${viewMode === mode ? 'bg-rose-600 text-white' : 'bg-surface text-secondary-hub hover:bg-subtle'}`}
                                >{label}</button>
                            ))}
                        </div>
                        {viewMode === 'cycle' && (
                            <label className="flex items-center gap-1.5 text-[11px] font-bold text-secondary-hub cursor-pointer">
                                <input type="checkbox" checked={onlyOut} onChange={(e) => setOnlyOut(e.target.checked)} />
                                Só quem tem semana sem 2 folgas
                            </label>
                        )}
                        {hasActiveFilters && (
                            <button type="button" onClick={clearAllFilters} className="inline-flex items-center gap-1 text-[11px] font-bold text-rose-600 hover:text-rose-500 cursor-pointer">
                                <X className="w-3.5 h-3.5" /> Limpar filtros
                            </button>
                        )}
                        <span className="text-[11px] text-muted-hub ml-auto" aria-live="polite">
                            {visibleItems.length} de {items.length} colaboradores
                        </span>
                    </div>
                )}

                {base && week && viewMode === 'week' && (
                    <>
                        <div className="flex flex-wrap items-center gap-2">
                            <button
                                type="button"
                                aria-label="Semana anterior"
                                disabled={weekIndex === 0}
                                onClick={() => goToWeek(Math.max(0, weekIndex - 1))}
                                className="p-1.5 rounded-lg border border-subtle bg-surface text-secondary-hub disabled:opacity-40 cursor-pointer disabled:cursor-default"
                            ><ChevronLeft className="w-4 h-4" /></button>
                            <select
                                aria-label="Semana do ciclo"
                                value={weekIndex}
                                onChange={(e) => goToWeek(Number(e.target.value))}
                                className="px-3 py-1.5 bg-surface border border-subtle rounded-lg text-xs text-primary-hub font-semibold outline-none focus:border-rose-500"
                            >
                                {weeks.map((w, i) => <option key={w.number} value={i}>{w.label}</option>)}
                            </select>
                            <button
                                type="button"
                                aria-label="Próxima semana"
                                disabled={weekIndex >= weeks.length - 1}
                                onClick={() => goToWeek(Math.min(weeks.length - 1, weekIndex + 1))}
                                className="p-1.5 rounded-lg border border-subtle bg-surface text-secondary-hub disabled:opacity-40 cursor-pointer disabled:cursor-default"
                            ><ChevronRight className="w-4 h-4" /></button>
                            {week.dates.length < 7 && <span className="text-[11px] text-muted-hub">Semana parcial: {week.dates.length} dias, de {WEEKDAY_SHORT[weekdayOfIso(week.dates[0])]} {isoToBr(week.dates[0]).slice(0, 5)} em diante</span>}
                        </div>

                        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5" role="group" aria-label="Resumo de folgas da semana (clique para filtrar)">
                            {CARDS.map((card) => {
                                const count = buckets[card.id].length;
                                const active = filter === card.id;
                                return (
                                    <button
                                        key={card.id}
                                        type="button"
                                        aria-pressed={active}
                                        onClick={() => setFilter(active ? null : card.id)}
                                        className={`text-left rounded-xl border px-4 py-3 transition-all cursor-pointer ${card.tone} ${active ? `ring-2 ${card.ring} shadow-sm` : 'hover:shadow-sm'} ${count === 0 && !active ? 'opacity-60' : ''}`}
                                    >
                                        <span className="block text-[11px] font-bold uppercase tracking-wider">{card.title}</span>
                                        <span className="flex items-baseline gap-1.5">
                                            <span className="text-2xl font-black leading-tight">{count}</span>
                                            <span className="text-[11px] font-medium">de {items.length}</span>
                                        </span>
                                        <span className="block text-[11px] opacity-80">{active ? 'Filtrando · clique para limpar' : card.hint}</span>
                                    </button>
                                );
                            })}
                        </div>

                        {filter && (
                            <div className="flex items-center gap-2 text-xs text-secondary-hub">
                                <span>Mostrando <strong>{visibleItems.length}</strong> de {items.length} colaboradores ({CARDS.find((c) => c.id === filter).title.toLowerCase()}).</span>
                                <button type="button" onClick={() => setFilter(null)} className="inline-flex items-center gap-1 font-bold text-rose-600 hover:text-rose-500 cursor-pointer">
                                    <X className="w-3.5 h-3.5" /> Limpar filtro
                                </button>
                            </div>
                        )}
                    </>
                )}
            </div>

            <div className="flex-1 overflow-auto pb-4">
                {loading ? (
                    <div className="flex items-center justify-center gap-2 py-16 text-xs font-bold text-secondary-hub">
                        <Loader2 className="w-4 h-4 animate-spin" /> Carregando ciclo...
                    </div>
                ) : !base || !week ? (
                    <p className="text-center text-xs text-muted-hub py-16">Importe o CSV do ciclo para visualizar a escala.</p>
                ) : visibleItems.length === 0 ? (
                    <div className="text-center text-xs text-muted-hub py-16 space-y-2">
                        <p>Nenhum colaborador encontrado com os filtros atuais.</p>
                        {hasActiveFilters && (
                            <button type="button" onClick={clearAllFilters} className="font-bold text-rose-600 hover:text-rose-500 cursor-pointer">Limpar filtros</button>
                        )}
                    </div>
                ) : (
                    <div className="bg-surface rounded-2xl border border-subtle w-max min-w-full mt-4 ml-4 sm:ml-6 mr-4 sm:mr-6">
                        <table className="w-full text-xs border-separate border-spacing-0">
                            <thead>
                                {viewMode === 'cycle' && (
                                    <tr className="text-muted-hub">
                                        <th scope="col" className="sticky left-0 top-0 z-30 bg-surface border-b border-subtle px-4 py-2" />
                                        {weeks.map((w) => (
                                            <th key={w.number} colSpan={w.dates.length} scope="colgroup" className="sticky top-0 z-20 bg-surface border-b border-l border-subtle px-2 py-2 text-[10px] font-bold uppercase tracking-wider whitespace-nowrap">
                                                {w.label}
                                            </th>
                                        ))}
                                        <th scope="col" className="sticky top-0 z-20 bg-surface border-b border-l border-subtle" />
                                    </tr>
                                )}
                                <tr className="text-left text-muted-hub uppercase tracking-wider">
                                    <th scope="col" className={`sticky left-0 z-30 bg-surface border-b border-subtle px-4 py-3 font-bold min-w-[12rem] ${viewMode === 'cycle' ? 'top-[34px]' : 'top-0'}`}>Colaborador</th>
                                    {columns.map(({ iso }) => (
                                        <th key={iso} scope="col" className={`sticky z-20 border-b border-subtle py-3 font-bold text-center whitespace-nowrap ${viewMode === 'cycle' ? 'top-[34px] px-1 text-[10px]' : 'top-0 px-2'} ${iso === dateIso ? 'bg-rose-100 text-rose-700' : 'bg-surface'}`}>
                                            {WEEKDAY_SHORT[weekdayOfIso(iso)]} <span className="block font-medium normal-case">{isoToBr(iso).slice(0, 5)}</span>
                                        </th>
                                    ))}
                                    <th scope="col" className={`sticky z-20 bg-surface border-b border-subtle px-4 py-3 font-bold ${viewMode === 'cycle' ? 'top-[34px]' : 'top-0'}`}>{viewMode === 'cycle' ? 'Resumo' : 'Semana'}</th>
                                </tr>
                            </thead>
                            <tbody>
                                {visibleItems.map((item) => {
                                    const compact = viewMode === 'cycle';
                                    const rest = weekRestCount(item.days, week);
                                    const kind = classifyRest(rest);
                                    const counts = countDays(item.days.slice(0, visibleDates.length));
                                    const outWeeks = compact ? weeksOutOfPattern(item.days, visibleDates) : [];
                                    const unmatched = base.match?.unmatched.includes(item.row);
                                    return (
                                        <tr key={item.key} className={`group hover:bg-subtle/50 ${unmatched ? 'opacity-60' : ''}`}>
                                            <td className="sticky left-0 z-10 bg-surface group-hover:bg-subtle border-b border-subtle px-4 py-2.5">
                                                <p className="font-bold text-primary-hub">{item.row.name}</p>
                                                {(item.row.shift || item.row.hours) && <p className="text-[11px] text-muted-hub">{[item.row.shift, item.row.hours].filter(Boolean).join(' · ')}</p>}
                                                {item.row.note && <p className="text-[11px] text-amber-600 dark:text-amber-400">{item.row.note}</p>}
                                            </td>
                                            {columns.map(({ iso, index: dayIndex }) => {
                                                const code = item.days[dayIndex] in CELL ? item.days[dayIndex] : 'T';
                                                const cell = CELL[code];
                                                const editable = !readOnly && code !== 'H';
                                                const weekStart = compact && weekdayOfIso(iso) === 1;
                                                const sizing = compact ? 'min-w-[1.75rem] px-1 py-1 text-[10px]' : 'min-w-[3.25rem] px-2 py-1.5 text-[11px]';
                                                const label = compact ? code : cell.text;
                                                const highlight = iso === dateIso ? 'ring-2 ring-rose-500' : '';
                                                return (
                                                    <td key={iso} className={`border-b border-subtle ${compact ? 'px-0.5 py-1.5' : 'px-1.5 py-2'} text-center ${weekStart ? 'border-l' : ''}`}>
                                                        {editable ? (
                                                            <button
                                                                type="button"
                                                                onClick={() => toggleDay(item, dayIndex)}
                                                                title={`${isoToBr(iso)} · ${cell.text}`}
                                                                aria-label={`${item.row.name}, ${isoToBr(iso)}: ${code === 'F' ? 'folga' : 'trabalha'}. Clique para alternar`}
                                                                className={`block w-full ${sizing} rounded-lg border font-bold transition-colors cursor-pointer hover:border-rose-400 ${cell.cls} ${highlight}`}
                                                            >{label}</button>
                                                        ) : (
                                                            <span title={`${isoToBr(iso)} · ${cell.text}`} className={`block ${sizing} rounded-lg border font-bold ${cell.cls} ${highlight}`}>{label}</span>
                                                        )}
                                                    </td>
                                                );
                                            })}
                                            <td className="border-b border-subtle px-4 py-2.5 whitespace-nowrap text-[11px]">
                                                {compact ? (
                                                    <span className={`font-bold ${outWeeks.length ? 'text-amber-600 dark:text-amber-400' : 'text-emerald-600 dark:text-emerald-400'}`}>
                                                        {outWeeks.length ? `Semana(s) sem 2 folgas: ${outWeeks.join(', ')}` : 'Todas as semanas com 2 folgas'}
                                                    </span>
                                                ) : (
                                                    <span className={`font-bold ${kind === 'two' ? 'text-emerald-600 dark:text-emerald-400' : kind === 'one' ? 'text-amber-600 dark:text-amber-400' : kind === 'zero' ? 'text-rose-600 dark:text-rose-400' : 'text-sky-600 dark:text-sky-400'}`}>
                                                        {rest} {rest === 1 ? 'folga' : 'folgas'}
                                                    </span>
                                                )}
                                                <span className="block text-muted-hub">semanas 1 a 3: {counts.work} trab. · {counts.off} folgas{counts.holiday ? ` · ${counts.holiday} feriado` : ''}</span>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                            <tfoot>
                                <tr>
                                    <th scope="row" className="sticky left-0 z-10 bg-subtle px-4 py-2.5 text-left text-[11px] font-bold text-secondary-hub">
                                        De folga no dia <span className="font-medium text-muted-hub">(entre os {visibleItems.length} listados)</span>
                                    </th>
                                    {columns.map(({ iso }, i) => (
                                        <td key={iso} className={`bg-subtle py-2.5 text-center font-bold text-secondary-hub ${viewMode === 'cycle' ? 'text-[10px]' : 'text-[11px]'} ${iso === dateIso ? 'text-rose-600' : ''}`}>{restPerDay[i]}</td>
                                    ))}
                                    <td className="bg-subtle" />
                                </tr>
                            </tfoot>
                        </table>
                    </div>
                )}
            </div>
        </div>
    );
}
