import React, { useEffect, useMemo, useState } from 'react';
import { Loader2, Save, Search, Info, CheckCircle2, AlertCircle } from 'lucide-react';
import { doc, setDoc } from 'firebase/firestore';
import { db } from '../services/firebase';
import { isViewerOnly } from '../services/rbac';
import { subscribeSharedCollection, subscribeSharedDocument } from '../services/dataCache';
import { useNotification } from '../context/NotificationContext';
import {
    SCHEDULE_5X2_COLLECTION, SCHEDULE_5X2_DOC, SCHEDULE_5X2_START, WEEK_DAYS_5X2,
    toggleOffDay, getRowStatus, buildAssignments, normalizeOffDays
} from '../utils/schedule5x2';
import Schedule5x2Cycle from './Schedule5x2Cycle';

const startLabel = (() => {
    const [y, m, d] = SCHEDULE_5X2_START.split('-');
    return `${d}/${m}/${y}`;
})();

const STATUS_TEXT = {
    empty: { text: 'Sem folgas definidas', cls: 'text-muted-hub' },
    incomplete: { text: 'Falta 1 folga', cls: 'text-amber-600 dark:text-amber-400' },
    ok: { text: '5x2 completo', cls: 'text-emerald-600 dark:text-emerald-400' },
    excess: { text: 'Mais de 2 folgas', cls: 'text-rose-600 dark:text-rose-400' }
};

/**
 * Escala 5x2 (5 dias de trabalho e 2 de folga por semana), valendo a partir de 14/12/2026.
 * Para cada colaborador ativo, marque os 2 dias da semana de folga. Grava em `schedule_5x2/config`.
 */
export default function Schedule5x2({ readOnly = false }) {
    const { showToast } = useNotification();
    const [collaborators, setCollaborators] = useState([]);
    const [rows, setRows] = useState({});          // id -> { name, shift, offDays }
    const [original, setOriginal] = useState({});
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [search, setSearch] = useState('');
    const [mode, setMode] = useState('cycle'); // 'cycle' (11 semanas) | 'weekly' (folgas fixas por dia da semana)

    useEffect(() => {
        const unsub = subscribeSharedCollection('collaborators', (items) => {
            setCollaborators(items
                .filter((c) => c.active !== false && String(c.status || '').toLowerCase() !== 'inativo' && !isViewerOnly(c))
                .map((c) => ({
                    id: c.id || c.firestoreId || c.uid,
                    name: c.name || c.email?.split('@')[0] || 'Colaborador',
                    shift: c.shift || ''
                }))
                .sort((a, b) => a.name.localeCompare(b.name)));
        });
        return () => unsub();
    }, []);

    useEffect(() => {
        let mounted = true;
        const unsub = subscribeSharedDocument(SCHEDULE_5X2_COLLECTION, SCHEDULE_5X2_DOC, (data) => {
            if (!mounted) return;
            const saved = buildAssignments(data?.assignments || {});
            setRows(saved);
            setOriginal(saved);
            setLoading(false);
        });
        const timer = setTimeout(() => { if (mounted) setLoading(false); }, 1200);
        return () => { mounted = false; clearTimeout(timer); unsub(); };
    }, []);

    const isDirty = useMemo(
        () => JSON.stringify(buildAssignments(rows)) !== JSON.stringify(buildAssignments(original)),
        [rows, original]
    );

    const visible = useMemo(() => {
        const q = search.trim().toLowerCase();
        return q ? collaborators.filter((c) => c.name.toLowerCase().includes(q)) : collaborators;
    }, [collaborators, search]);

    const summary = useMemo(() => {
        const counts = { ok: 0, pending: 0 };
        collaborators.forEach((c) => {
            if (getRowStatus(rows[c.id]?.offDays) === 'ok') counts.ok += 1; else counts.pending += 1;
        });
        return counts;
    }, [collaborators, rows]);

    const toggle = (colab, day) => {
        if (readOnly) return;
        setRows((prev) => ({
            ...prev,
            [colab.id]: { name: colab.name, shift: colab.shift, offDays: toggleOffDay(prev[colab.id]?.offDays, day) }
        }));
    };

    const handleSave = async () => {
        if (readOnly) return;
        setSaving(true);
        try {
            const assignments = buildAssignments(rows);
            // Sem merge: um colaborador que ficou sem folgas precisa sair do documento
            await setDoc(doc(db, SCHEDULE_5X2_COLLECTION, SCHEDULE_5X2_DOC), {
                startDate: SCHEDULE_5X2_START,
                assignments,
                updatedAt: new Date()
            });
            setRows(assignments);
            setOriginal(assignments);
            showToast('Escala 5x2 salva com sucesso!', 'success');
        } catch (err) {
            console.error('Erro ao salvar escala 5x2:', err);
            showToast('Erro ao salvar a escala 5x2.', 'error');
        } finally {
            setSaving(false);
        }
    };

    const modeSwitch = (
        <div className="px-4 sm:px-6 pt-4 shrink-0">
            <div className="inline-flex bg-subtle p-0.5 rounded-xl border border-subtle text-xs font-bold" role="tablist" aria-label="Modo da Escala 5x2">
                {[{ id: 'cycle', label: 'Ciclo de 11 semanas' }, { id: 'weekly', label: 'Folgas semanais' }].map((m) => (
                    <button
                        key={m.id}
                        type="button"
                        role="tab"
                        aria-selected={mode === m.id}
                        onClick={() => setMode(m.id)}
                        className={`px-3.5 py-1.5 rounded-lg transition-all cursor-pointer ${mode === m.id ? 'bg-surface text-primary-hub shadow-xs font-black' : 'text-secondary-hub hover:text-primary-hub'}`}
                    >
                        {m.label}
                    </button>
                ))}
            </div>
        </div>
    );

    if (mode === 'cycle') {
        return (
            <div className="flex-1 flex flex-col overflow-hidden">
                {modeSwitch}
                <Schedule5x2Cycle readOnly={readOnly} />
            </div>
        );
    }

    return (
        <div className="flex-1 flex flex-col overflow-hidden">
            {modeSwitch}
            <div className="px-4 sm:px-6 pt-4 shrink-0 space-y-3">
                <div className="flex items-start gap-3 rounded-xl border border-sky-200 bg-sky-50 px-4 py-3 text-sky-900" role="note">
                    <Info className="w-5 h-5 mt-0.5 shrink-0 text-sky-600" aria-hidden="true" />
                    <p className="text-sm leading-snug">
                        A escala <strong>5x2</strong> (5 dias de trabalho e 2 de folga por semana) vale a partir de <strong>segunda-feira, {startLabel}</strong>.
                        Marque os 2 dias de folga de cada colaborador e salve.
                    </p>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="relative">
                        <Search className="w-3.5 h-3.5 text-muted-hub absolute left-3 top-2.5" aria-hidden="true" />
                        <input
                            type="search"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Buscar colaborador"
                            aria-label="Buscar colaborador"
                            className="pl-8 pr-3 py-2 bg-surface border border-subtle rounded-xl text-xs outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 text-primary-hub placeholder:text-muted-hub w-56"
                        />
                    </div>
                    <div className="flex items-center gap-3">
                        <span className="text-xs text-secondary-hub">
                            <strong className="text-emerald-600 dark:text-emerald-400">{summary.ok}</strong> completos · <strong className="text-amber-600 dark:text-amber-400">{summary.pending}</strong> pendentes
                        </span>
                        {!readOnly && (
                            <button
                                type="button"
                                onClick={handleSave}
                                disabled={saving || !isDirty}
                                className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-colors cursor-pointer ${isDirty ? 'bg-rose-600 hover:bg-rose-500 text-white' : 'bg-subtle text-muted-hub border border-subtle cursor-default'}`}
                            >
                                {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                                <span>{saving ? 'Salvando...' : isDirty ? 'Salvar Escala 5x2' : 'Salvo'}</span>
                            </button>
                        )}
                    </div>
                </div>
            </div>

            <div className="flex-1 overflow-auto px-4 sm:px-6 py-4">
                {loading ? (
                    <div className="flex items-center justify-center gap-2 py-16 text-xs font-bold text-secondary-hub">
                        <Loader2 className="w-4 h-4 animate-spin" /> Carregando escala 5x2...
                    </div>
                ) : visible.length === 0 ? (
                    <p className="text-center text-xs text-muted-hub py-16">Nenhum colaborador encontrado.</p>
                ) : (
                    <div className="bg-surface rounded-2xl border border-subtle overflow-x-auto">
                        <table className="w-full text-xs">
                            <thead>
                                <tr className="border-b border-subtle text-left text-muted-hub uppercase tracking-wider">
                                    <th scope="col" className="px-4 py-3 font-bold">Colaborador</th>
                                    {WEEK_DAYS_5X2.map((d) => (
                                        <th key={d.id} scope="col" className="px-2 py-3 font-bold text-center" title={d.label}>{d.short}</th>
                                    ))}
                                    <th scope="col" className="px-4 py-3 font-bold">Situação</th>
                                </tr>
                            </thead>
                            <tbody>
                                {visible.map((colab) => {
                                    const offDays = normalizeOffDays(rows[colab.id]?.offDays);
                                    const status = getRowStatus(offDays);
                                    return (
                                        <tr key={colab.id} className="border-b border-subtle last:border-0 hover:bg-subtle/50">
                                            <td className="px-4 py-2.5">
                                                <p className="font-bold text-primary-hub">{colab.name}</p>
                                                {colab.shift && <p className="text-[11px] text-muted-hub">{colab.shift}</p>}
                                            </td>
                                            {WEEK_DAYS_5X2.map((d) => {
                                                const off = offDays.includes(d.id);
                                                return (
                                                    <td key={d.id} className="px-1.5 py-2 text-center">
                                                        <button
                                                            type="button"
                                                            disabled={readOnly}
                                                            aria-pressed={off}
                                                            aria-label={`${colab.name}, ${d.label}: ${off ? 'folga' : 'trabalha'}`}
                                                            onClick={() => toggle(colab, d.id)}
                                                            className={`w-full min-w-[3.25rem] px-2 py-1.5 rounded-lg border text-[11px] font-bold transition-colors ${off
                                                                ? 'bg-rose-100 text-rose-700 border-rose-300'
                                                                : 'bg-canvas text-secondary-hub border-subtle hover:border-rose-300'} ${readOnly ? 'cursor-default' : 'cursor-pointer'}`}
                                                        >
                                                            {off ? 'Folga' : 'Trab.'}
                                                        </button>
                                                    </td>
                                                );
                                            })}
                                            <td className={`px-4 py-2.5 font-semibold whitespace-nowrap ${STATUS_TEXT[status].cls}`}>
                                                <span className="inline-flex items-center gap-1.5">
                                                    {status === 'ok' ? <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" /> : status === 'empty' ? null : <AlertCircle className="w-3.5 h-3.5" aria-hidden="true" />}
                                                    {STATUS_TEXT[status].text}
                                                </span>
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
