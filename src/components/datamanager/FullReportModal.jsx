import React, { useMemo, useState } from 'react';
import { FileSpreadsheet, X, Search, Loader2, Download, CalendarRange } from 'lucide-react';
import { exportFullReport } from '../../services/fullReportService';
import { useNotification } from '../../context/NotificationContext';
import { getPeriodRange } from '../../utils/fullReportExport';
import { ModalFrame } from '../ui/Modal';

const todayISO = () => new Date().toISOString().slice(0, 10);

// Mês anterior ao atual (YYYY-MM): quase sempre é o que se precisa fechar
const previousMonth = () => {
    const d = new Date();
    d.setDate(1);
    d.setMonth(d.getMonth() - 1);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
};

const PERIOD_MODES = [
    { id: 'month', label: 'Por mês' },
    { id: 'range', label: 'Intervalo' },
    { id: 'all', label: 'Todo o histórico' },
];

/**
 * Relatório Completo em Excel: um colaborador, vários ou toda a equipe, com período por mês.
 * `collaborators`: [{ id, name, shift, active }]
 */
const FullReportModal = ({ collaborators = [], qaProcesses = {}, onClose }) => {
    const { showToast } = useNotification();

    const [scopeMode, setScopeMode] = useState('all'); // 'all' | 'selected'
    const [selected, setSelected] = useState([]);
    const [search, setSearch] = useState('');

    const [periodMode, setPeriodMode] = useState('month');
    const [month, setMonth] = useState(previousMonth());
    const [from, setFrom] = useState('');
    const [to, setTo] = useState(todayISO());

    const [onlyOpenReports, setOnlyOpenReports] = useState(true);
    const [busy, setBusy] = useState(false);

    const sorted = useMemo(
        () => [...collaborators].sort((a, b) => (a.name || '').localeCompare(b.name || '')),
        [collaborators]
    );
    const visible = useMemo(() => {
        const q = search.trim().toLowerCase();
        return q ? sorted.filter((c) => (c.name || '').toLowerCase().includes(q)) : sorted;
    }, [sorted, search]);

    const period = useMemo(() => {
        if (periodMode === 'month') return { mode: 'month', month };
        if (periodMode === 'range') return { mode: 'range', from, to };
        return { mode: 'all' };
    }, [periodMode, month, from, to]);

    const toggle = (id) => setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

    const periodInvalid =
        (periodMode === 'month' && !month) ||
        (periodMode === 'range' && (!from || (to && to < from)));
    const scopeInvalid = scopeMode === 'selected' && selected.length === 0;

    const handleGenerate = async (e) => {
        e.preventDefault();
        if (busy || periodInvalid || scopeInvalid) return;
        setBusy(true);
        try {
            const { filename, counts } = await exportFullReport({
                period,
                colabIds: scopeMode === 'selected' ? selected : [],
                onlyOpenReports,
                collaborators,
                qaProcesses,
            });
            const total = Object.values(counts).reduce((s, n) => s + n, 0);
            showToast(
                total === 0
                    ? `"${filename}" gerado, mas sem registros no recorte escolhido.`
                    : `"${filename}" gerado: ${counts.feedbacks} feedbacks, ${counts.desempenho} avaliações, ${counts.analises} análises 1:1, ${counts.auditorias} auditorias e ${counts.chamados} chamados.`,
                total === 0 ? 'warning' : 'success'
            );
            onClose();
        } catch (err) {
            console.error('Erro ao gerar relatório completo:', err);
            showToast('Erro ao gerar o relatório: ' + (err.message || 'falha inesperada'), 'error');
        } finally {
            setBusy(false);
        }
    };

    const choiceCls = (active) =>
        `px-3.5 py-2 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
            active ? 'border-red-600 bg-red-50/60 text-red-700 ring-2 ring-red-600/20' : 'border-subtle bg-surface text-secondary-hub hover:border-strong'
        }`;
    const inputCls = 'px-3 py-2 text-xs bg-surface border border-subtle rounded-xl font-semibold text-primary-hub focus:outline-none focus:ring-1 focus:ring-red-500';

    return (
        <ModalFrame className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs" onClose={onClose} label="Relatório completo">
            <div className="bg-surface rounded-3xl max-w-xl w-full border border-subtle shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
                <div className="bg-gradient-to-r from-zinc-950 via-zinc-900 to-zinc-950 p-5 text-white flex items-center justify-between border-b border-zinc-800">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-emerald-600/20 border border-emerald-500/30 text-emerald-400 flex items-center justify-center shrink-0">
                            <FileSpreadsheet className="w-5 h-5" />
                        </div>
                        <div>
                            <h3 className="font-black text-base tracking-tight">Relatório Completo (Excel)</h3>
                            <p className="text-xs text-zinc-400">Feedbacks, desempenho, análises 1:1, auditorias QA e chamados.</p>
                        </div>
                    </div>
                    <button type="button" onClick={onClose} className="text-zinc-400 hover:text-white p-1.5 rounded-xl hover:bg-zinc-800/80 transition-colors cursor-pointer" aria-label="Fechar">
                        <X className="w-5 h-5" />
                    </button>
                </div>

                <form onSubmit={handleGenerate} className="p-6 space-y-5 overflow-y-auto flex-1">
                    {/* 1. PERÍODO */}
                    <div>
                        <label className="block text-xs font-black text-secondary-hub uppercase tracking-wider mb-2">1. Período</label>
                        <div className="flex flex-wrap gap-2 mb-3">
                            {PERIOD_MODES.map((m) => (
                                <button key={m.id} type="button" onClick={() => setPeriodMode(m.id)} className={choiceCls(periodMode === m.id)}>{m.label}</button>
                            ))}
                        </div>
                        {periodMode === 'month' && (
                            <div className="flex items-center gap-3">
                                <input type="month" value={month} onChange={(e) => setMonth(e.target.value)} className={inputCls} aria-label="Mês do relatório" />
                                <span className="text-[11px] text-secondary-hub capitalize">{getPeriodRange(period).label}</span>
                            </div>
                        )}
                        {periodMode === 'range' && (
                            <div className="flex flex-wrap items-center gap-2">
                                <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className={inputCls} aria-label="Data inicial" />
                                <span className="text-xs text-secondary-hub">até</span>
                                <input type="date" value={to} onChange={(e) => setTo(e.target.value)} className={inputCls} aria-label="Data final" />
                            </div>
                        )}
                        {periodMode === 'all' && (
                            <p className="text-[11px] text-secondary-hub flex items-center gap-1.5"><CalendarRange className="w-3.5 h-3.5" /> Traz tudo o que existe, sem corte de data.</p>
                        )}
                        {periodInvalid && <p className="text-[11px] text-red-600 mt-2 font-semibold">Confira as datas: informe o início e não deixe o fim antes dele.</p>}
                    </div>

                    {/* 2. COLABORADORES */}
                    <div>
                        <label className="block text-xs font-black text-secondary-hub uppercase tracking-wider mb-2">2. Colaboradores</label>
                        <div className="flex flex-wrap gap-2 mb-3">
                            <button type="button" onClick={() => setScopeMode('all')} className={choiceCls(scopeMode === 'all')}>Toda a equipe</button>
                            <button type="button" onClick={() => setScopeMode('selected')} className={choiceCls(scopeMode === 'selected')}>
                                Escolher colaboradores{selected.length ? ` (${selected.length})` : ''}
                            </button>
                        </div>
                        {scopeMode === 'selected' && (
                            <div className="border border-subtle rounded-2xl overflow-hidden">
                                <div className="relative border-b border-subtle">
                                    <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-muted-hub" />
                                    <input
                                        type="text"
                                        value={search}
                                        onChange={(e) => setSearch(e.target.value)}
                                        placeholder="Buscar pelo nome..."
                                        className="w-full pl-9 pr-3 py-2 text-xs bg-surface focus:outline-none"
                                    />
                                </div>
                                <div className="flex items-center justify-between px-3 py-1.5 bg-subtle text-[11px] font-bold text-secondary-hub">
                                    <button type="button" className="hover:text-primary-hub cursor-pointer" onClick={() => setSelected((p) => [...new Set([...p, ...visible.map((c) => c.id)])])}>Marcar visíveis</button>
                                    <button type="button" className="hover:text-primary-hub cursor-pointer" onClick={() => setSelected([])}>Limpar</button>
                                </div>
                                <div className="max-h-52 overflow-y-auto divide-y divide-subtle">
                                    {visible.map((c) => (
                                        <label key={c.id} className="flex items-center gap-2.5 px-3 py-2 text-xs cursor-pointer hover:bg-subtle">
                                            <input type="checkbox" checked={selected.includes(c.id)} onChange={() => toggle(c.id)} className="accent-red-600" />
                                            <span className="font-semibold text-primary-hub flex-1 truncate">{c.name}</span>
                                            {c.active === false && <span className="text-[10px] text-muted-hub">inativo</span>}
                                            <span className="text-[10px] text-muted-hub uppercase">{c.shift || ''}</span>
                                        </label>
                                    ))}
                                    {visible.length === 0 && <p className="p-3 text-xs text-secondary-hub">Nenhum colaborador encontrado.</p>}
                                </div>
                            </div>
                        )}
                        {scopeInvalid && <p className="text-[11px] text-red-600 mt-2 font-semibold">Marque pelo menos um colaborador.</p>}
                    </div>

                    {/* 3. CHAMADOS */}
                    <div>
                        <label className="block text-xs font-black text-secondary-hub uppercase tracking-wider mb-2">3. Chamados</label>
                        <label className="flex items-center gap-2.5 text-xs cursor-pointer">
                            <input type="checkbox" checked={onlyOpenReports} onChange={(e) => setOnlyOpenReports(e.target.checked)} className="accent-red-600" />
                            <span className="font-semibold text-primary-hub">Somente chamados em aberto</span>
                        </label>
                        <p className="text-[11px] text-secondary-hub mt-1 ml-6">Desmarque para incluir também os resolvidos e cancelados. Um colaborador conta como solicitante ou responsável.</p>
                    </div>

                    <div className="flex items-center justify-end gap-2 pt-1">
                        <button type="button" onClick={onClose} className="px-4 py-2 text-xs font-bold text-secondary-hub hover:text-primary-hub rounded-xl cursor-pointer">Cancelar</button>
                        <button
                            type="submit"
                            disabled={busy || periodInvalid || scopeInvalid}
                            className="px-5 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 bg-red-600 hover:bg-red-700 text-white shadow-xs transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
                            <span>{busy ? 'Gerando...' : 'Gerar Excel'}</span>
                        </button>
                    </div>
                </form>
            </div>
        </ModalFrame>
    );
};

export default FullReportModal;
