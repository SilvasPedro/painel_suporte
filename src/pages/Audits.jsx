import React, { useState, useEffect, useMemo } from 'react';
import { isQaAnalyzed } from '../services/rbac';
import { 
    ShieldCheck, Plus, Loader2, AlertTriangle, PieChart as PieIcon 
} from 'lucide-react';
import { collection, doc, addDoc, updateDoc, deleteDoc } from 'firebase/firestore';
import { db } from '../services/firebase';
import { subscribeSharedCollection } from '../services/dataCache';
import { useNotification } from '../context/NotificationContext';
import { useAuth } from '../context/AuthContext';
import { findDuplicateAudit } from '../utils/auditProtocol';

import DonutChart from '../components/audits/DonutChart';
import AuditMetrics from '../components/audits/AuditMetrics';
import AuditFilters from '../components/audits/AuditFilters';
import AuditRanking from '../components/audits/AuditRanking';
import AuditTable from '../components/audits/AuditTable';
import AuditFormModal from '../components/audits/AuditFormModal';
import { clearDraft, draftKey, DRAFT_FORMS } from '../utils/draftStorage';
import AuditDetailsModal from '../components/audits/AuditDetailsModal';
import { ModalFrame } from '../components/ui/Modal';

export default function Audits() {
    const { showToast } = useNotification();
    const { currentUser } = useAuth();
    
    const [audits, setAudits] = useState([]);
    const [qaProcesses, setQaProcesses] = useState([]);
    const [collaboratorsMap, setCollaboratorsMap] = useState({});
    const [collaboratorsList, setCollaboratorsList] = useState([]);
    const [excludedColabIds, setExcludedColabIds] = useState(() => new Set());
    const [loading, setLoading] = useState(true);

    // Estados de Filtros
    const [searchTerm, setSearchTerm] = useState('');
    const [periodFilter, setPeriodFilter] = useState('all'); // 'all' | 'today' | '7d' | 'month'
    const [dateFilter, setDateFilter] = useState('');
    const [statusFilter, setStatusFilter] = useState('all'); // 'all' | 'Conforme' | 'Não Conforme'
    const [processFilter, setProcessFilter] = useState('all');
    const [colabFilter, setColabFilter] = useState('all');
    const [sortBy, setSortBy] = useState('recent'); // 'recent' | 'oldest' | 'score_desc' | 'score_asc'

    const getAuditLocalDate = (audit) => {
        if (!audit) return null;
        if (audit.date) {
            if (typeof audit.date === 'string') {
                if (/^\d{4}-\d{2}-\d{2}/.test(audit.date)) {
                    const [y, m, d] = audit.date.substring(0, 10).split('-').map(Number);
                    return new Date(y, m - 1, d);
                }
                if (/^\d{2}\/\d{2}\/\d{4}/.test(audit.date)) {
                    const [d, m, y] = audit.date.substring(0, 10).split('/').map(Number);
                    return new Date(y, m - 1, d);
                }
                const parsed = new Date(audit.date);
                if (!isNaN(parsed.getTime())) return parsed;
            } else if (typeof audit.date === 'object') {
                if (typeof audit.date.toDate === 'function') return audit.date.toDate();
                if (audit.date instanceof Date) return audit.date;
            }
        }
        if (audit.createdAt) {
            if (typeof audit.createdAt.toDate === 'function') return audit.createdAt.toDate();
            if (audit.createdAt instanceof Date) return audit.createdAt;
            const parsed = new Date(audit.createdAt);
            if (!isNaN(parsed.getTime())) return parsed;
        }
        return null;
    };

    // Modais
    const [isFormModalOpen, setIsFormModalOpen] = useState(false);
    const [editingAudit, setEditingAudit] = useState(null);
    const [isDetailsModalOpen, setIsDetailsModalOpen] = useState(false);
    const [viewingAudit, setViewingAudit] = useState(null);
    const [deletingId, setDeletingId] = useState(null);
    const [saving, setSaving] = useState(false);

    // --- CARREGAMENTO DO FIRESTORE EM TEMPO REAL VIA CACHE ---
    useEffect(() => {
        // 1. Busca Colaboradores
        const unsubColabs = subscribeSharedCollection("collaborators", (items) => {
            const map = {};
            const list = [];
            const excluded = new Set();
            items.forEach(d => {
                map[d.id] = d.name;
                // Inativos e Supervisor/Líder/Qualidade não entram nas análises de QA
                if (!isQaAnalyzed(d)) {
                    excluded.add(d.id);
                    return;
                }
                list.push({ id: d.id, name: d.name, photoUrl: d.photoUrl || d.photoURL || null });
            });
            list.sort((a, b) => (a.name || '').localeCompare(b.name || ''));
            setCollaboratorsMap(map);
            setCollaboratorsList(list);
            setExcludedColabIds(excluded);
        });

        // 2. Busca Processos/Checklists de QA
        const unsubProcesses = subscribeSharedCollection("qa_processes", (items) => {
            const fetched = [...items];
            fetched.sort((a, b) => (a.name || '').localeCompare(b.name || ''));
            setQaProcesses(fetched);
        });

        // 3. Busca Auditorias
        // Histórico completo (sem o teto de 300 do FinOps): a taxa global e o ranking precisam de todas as auditorias
        const unsubAudits = subscribeSharedCollection("qa_audits", (items) => {
            setAudits(items);
            setLoading(false);
        }, { disableLimit: true });

        return () => { 
            unsubColabs(); 
            unsubProcesses(); 
            unsubAudits(); 
        };
    }, []);

    // Auditorias de quem não entra nas análises (inativos, Supervisor, Líder, Qualidade) ficam fora da lista, da taxa e do ranking
    const scopedAudits = useMemo(
        () => audits.filter(a => !excludedColabIds.has(a.colabId)),
        [audits, excludedColabIds]
    );

    // --- FILTRAGEM E ORDENAÇÃO DE AUDITORIAS ---
    const filteredAudits = useMemo(() => {
        const now = new Date();
        const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
        const sevenDaysAgo = startOfToday - (7 * 24 * 60 * 60 * 1000);

        return scopedAudits.filter(audit => {
            const auditDate = getAuditLocalDate(audit);

            // 1. Filtro de Texto (busca)
            if (searchTerm.trim()) {
                const query = searchTerm.toLowerCase();
                const colabName = (collaboratorsMap[audit.colabId] || '').toLowerCase();
                const protocol = (audit.protocol || '').toLowerCase();
                const processName = (audit.processName || '').toLowerCase();
                const notes = (audit.notes || '').toLowerCase();
                const dateBr = auditDate ? auditDate.toLocaleDateString('pt-BR') : '';
                const dateIso = typeof audit.date === 'string' ? audit.date : '';

                const match = colabName.includes(query) || 
                              protocol.includes(query) || 
                              processName.includes(query) || 
                              notes.includes(query) ||
                              dateBr.includes(query) ||
                              dateIso.includes(query);
                if (!match) return false;
            }

            // 2. Filtro de Status
            if (statusFilter !== 'all' && audit.status !== statusFilter) {
                return false;
            }

            // 3. Filtro de Processo
            if (processFilter !== 'all' && audit.processId !== processFilter) {
                return false;
            }

            // 4. Filtro de Colaborador
            if (colabFilter !== 'all' && audit.colabId !== colabFilter) {
                return false;
            }

            // 5. Filtro de Período
            if (periodFilter !== 'all') {
                if (!auditDate) return false;
                if (periodFilter === 'today') {
                    const isSameDay = 
                        auditDate.getFullYear() === now.getFullYear() &&
                        auditDate.getMonth() === now.getMonth() &&
                        auditDate.getDate() === now.getDate();
                    if (!isSameDay) return false;
                } else if (periodFilter === '7d') {
                    if (auditDate.getTime() < sevenDaysAgo) return false;
                } else if (periodFilter === 'month') {
                    if (auditDate.getFullYear() !== now.getFullYear() || auditDate.getMonth() !== now.getMonth()) return false;
                }
            }

            // 6. Filtro de Data Específica
            if (dateFilter.trim()) {
                if (!auditDate) return false;
                const q = dateFilter.trim().toLowerCase();
                const dateBr = auditDate.toLocaleDateString('pt-BR');
                const dateIso = `${auditDate.getFullYear()}-${String(auditDate.getMonth() + 1).padStart(2, '0')}-${String(auditDate.getDate()).padStart(2, '0')}`;
                const rawDate = typeof audit.date === 'string' ? audit.date.toLowerCase() : '';
                if (!dateBr.includes(q) && !dateIso.includes(q) && !rawDate.includes(q)) {
                    return false;
                }
            }

            return true;
        }).sort((a, b) => {
            // Ordenação
            const dateA = getAuditLocalDate(a);
            const dateB = getAuditLocalDate(b);
            const timeA = dateA ? dateA.getTime() : 0;
            const timeB = dateB ? dateB.getTime() : 0;

            if (sortBy === 'recent') {
                return timeB - timeA;
            }
            if (sortBy === 'oldest') {
                return timeA - timeB;
            }
            if (sortBy === 'score_desc') {
                const scoreA = a.score !== undefined ? a.score : (a.status === 'Conforme' ? 100 : 0);
                const scoreB = b.score !== undefined ? b.score : (b.status === 'Conforme' ? 100 : 0);
                return scoreB - scoreA;
            }
            if (sortBy === 'score_asc') {
                const scoreA = a.score !== undefined ? a.score : (a.status === 'Conforme' ? 100 : 0);
                const scoreB = b.score !== undefined ? b.score : (b.status === 'Conforme' ? 100 : 0);
                return scoreA - scoreB;
            }
            return 0;
        });
    }, [scopedAudits, searchTerm, statusFilter, processFilter, colabFilter, periodFilter, dateFilter, sortBy, collaboratorsMap]);

    // --- CÁLCULO DE DASHBOARD STATS E RANKING ---
    const { dashboardStats, rankingData, pieData } = useMemo(() => {
        const stats = { 
            total: 0, 
            conformes: 0, 
            naoConformes: 0, 
            taxa: 0,
            evaluatedColabsCount: 0,
            totalColabsCount: collaboratorsList.length
        };
        const colabStats = {};

        // Baseia as estatísticas na seleção filtrada atual
        filteredAudits.forEach(audit => {
            stats.total++;
            const isConforme = audit.status === 'Conforme';
            
            if (isConforme) stats.conformes++;
            else stats.naoConformes++;

            if (audit.colabId) {
                if (!colabStats[audit.colabId]) {
                    colabStats[audit.colabId] = { 
                        id: audit.colabId, 
                        name: collaboratorsMap[audit.colabId] || 'Desconhecido', 
                        total: 0, 
                        conformes: 0 
                    };
                }
                colabStats[audit.colabId].total++;
                if (isConforme) colabStats[audit.colabId].conformes++;
            }
        });

        stats.taxa = stats.total > 0 ? ((stats.conformes / stats.total) * 100).toFixed(1) : '0.0';
        stats.evaluatedColabsCount = Object.keys(colabStats).length;

        // Data da última análise de cada colaborador (considera todo o histórico, não só o filtro atual)
        const lastAuditByColab = {};
        scopedAudits.forEach(a => {
            const d = a.colabId ? getAuditLocalDate(a) : null;
            if (!d) return;
            const t = d.getTime();
            if (!lastAuditByColab[a.colabId] || t > lastAuditByColab[a.colabId]) lastAuditByColab[a.colabId] = t;
        });

        const photoByColab = {};
        collaboratorsList.forEach(c => { if (c.photoUrl) photoByColab[c.id] = c.photoUrl; });

        const ranking = Object.values(colabStats).map(c => ({
            ...c,
            taxa: ((c.conformes / c.total) * 100).toFixed(1),
            lastAuditAt: lastAuditByColab[c.id] || null,
            photoUrl: photoByColab[c.id] || null
        })).sort((a, b) => parseFloat(b.taxa) - parseFloat(a.taxa) || b.total - a.total); 

        const pData = [
            { name: 'Conformes', value: stats.conformes, color: '#10b981' },
            { name: 'Não Conformes', value: stats.naoConformes, color: '#ef4444' }
        ];

        return { dashboardStats: stats, rankingData: ranking, pieData: pData };
    }, [scopedAudits, filteredAudits, collaboratorsMap, collaboratorsList]);

    const hasActiveFilters = searchTerm !== '' || periodFilter !== 'all' || dateFilter !== '' || statusFilter !== 'all' || processFilter !== 'all' || colabFilter !== 'all' || sortBy !== 'recent';

    const handleResetFilters = () => {
        setSearchTerm('');
        setPeriodFilter('all');
        setDateFilter('');
        setStatusFilter('all');
        setProcessFilter('all');
        setColabFilter('all');
        setSortBy('recent');
    };

    // --- AÇÕES DO FORMULÁRIO (SALVAR AUDITORIA) ---
    const handleOpenNewModal = () => {
        setEditingAudit(null);
        setIsFormModalOpen(true);
    };

    const handleOpenEditModal = (audit) => {
        setEditingAudit(audit);
        setIsFormModalOpen(true);
    };

    const handleOpenViewModal = (audit) => {
        setViewingAudit(audit);
        setIsDetailsModalOpen(true);
    };

    const handleSaveAudit = async (payload) => {
        // Segunda barreira: outra pessoa pode ter auditado o mesmo protocolo com o modal aberto
        if (findDuplicateAudit(audits, payload.protocol, editingAudit?.id || null)) {
            showToast("Este protocolo já foi auditado.", "error");
            return;
        }
        setSaving(true);
        try {
            const dataToSave = {
                ...payload,
                updatedAt: new Date()
            };

            if (editingAudit?.id) {
                await updateDoc(doc(db, "qa_audits", editingAudit.id), dataToSave);
                showToast("Auditoria atualizada com sucesso!", "success");
            } else {
                dataToSave.evaluatorId = currentUser?.firestoreId || currentUser?.uid || 'unknown';
                dataToSave.evaluatorName = currentUser?.name || currentUser?.displayName || currentUser?.email || 'Administrador';
                dataToSave.createdAt = new Date();
                
                await addDoc(collection(db, "qa_audits"), dataToSave);
                clearDraft(draftKey(currentUser?.uid, DRAFT_FORMS.auditNew.formId, DRAFT_FORMS.auditNew.scope));
                showToast("Auditoria registrada com sucesso!", "success");
            }
            setIsFormModalOpen(false);
            setEditingAudit(null);
        } catch (error) {
            showToast("Erro ao salvar: " + error.message, "error");
        } finally {
            setSaving(false);
        }
    };

    const handleDeleteAudit = async () => {
        if (!deletingId) return;
        try {
            await deleteDoc(doc(db, "qa_audits", deletingId));
            showToast("Auditoria removida com sucesso.", "success");
            setDeletingId(null);
        } catch (error) {
            showToast("Erro ao excluir auditoria: " + error.message, "error");
        }
    };

    // --- EXPORTAR CSV ---
    const handleExportCsv = () => {
        if (filteredAudits.length === 0) {
            showToast("Nenhum registro para exportar com os filtros atuais.", "error");
            return;
        }

        const headers = ["Data", "Colaborador", "Protocolo", "Canal", "Processo", "Status", "Score(%)", "Avaliador", "Observações"];
        const rows = filteredAudits.map(a => [
            `"${a.date || ''}"`,
            `"${(collaboratorsMap[a.colabId] || 'Desconhecido').replace(/"/g, '""')}"`,
            `"${(a.protocol || '').replace(/"/g, '""')}"`,
            `"${(a.channel || 'Ticket').replace(/"/g, '""')}"`,
            `"${(a.processName || '').replace(/"/g, '""')}"`,
            `"${a.status || ''}"`,
            `"${a.score !== undefined ? a.score : (a.status === 'Conforme' ? 100 : 0)}"`,
            `"${(a.evaluatorName || '').replace(/"/g, '""')}"`,
            `"${(a.notes || '').replace(/"/g, '""').replace(/\n/g, ' ')}"`
        ]);

        const csvContent = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows.map(e => e.join(","))].join("\n");
        const encodedUri = encodeURI(csvContent);
        const link = document.createElement("a");
        link.setAttribute("href", encodedUri);
        link.setAttribute("download", `auditorias_qa_${new Date().toISOString().split('T')[0]}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);

        showToast("Relatório CSV gerado com sucesso!", "success");
    };

    if (loading) {
        return (
            <div className="flex-1 flex flex-col justify-center items-center h-full bg-subtle">
                <Loader2 className="w-9 h-9 text-red-600 animate-spin mb-3" />
                <span className="text-xs font-bold text-secondary-hub uppercase tracking-wider">
                    Carregando painel de qualidade...
                </span>
            </div>
        );
    }

    return (
        <div className="flex-1 p-4 sm:p-6 h-full overflow-y-auto bg-subtle flex flex-col">
            {/* Cabeçalho da Página */}
            <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-5 gap-4 shrink-0">
                <div className="space-y-1">
                    <div className="flex items-center gap-2 mb-1 text-xs font-semibold text-rose-500 uppercase tracking-wider">
    <ShieldCheck className="w-3.5 h-3.5" />
    <span>Qualidade &amp; Conformidade</span>
</div>
<div className="flex items-center gap-2.5 flex-wrap">
<h1 className="font-brand text-2xl sm:text-3xl font-bold text-primary-hub tracking-tight">
                            Auditorias de Qualidade (QA)
                        </h1>
                    </div>
                    <p className="text-sm text-secondary-hub">
                        Gestão de conformidade, checklists auditáveis e histórico de desempenho da equipe.
                    </p>
                </div>

                <button
                    id="btn-nova-auditoria"
                    onClick={handleOpenNewModal}
                    className="w-full sm:w-auto flex items-center justify-center gap-2 text-white cursor-pointer btn-primary-std"
                >
                    <Plus className="w-4 h-4" />
                    <span>Nova Auditoria</span>
                </button>
            </header>

            {/* Barra de Filtros Completos */}
            <AuditFilters
                searchTerm={searchTerm}
                setSearchTerm={setSearchTerm}
                periodFilter={periodFilter}
                setPeriodFilter={setPeriodFilter}
                dateFilter={dateFilter}
                setDateFilter={setDateFilter}
                statusFilter={statusFilter}
                setStatusFilter={setStatusFilter}
                processFilter={processFilter}
                setProcessFilter={setProcessFilter}
                colabFilter={colabFilter}
                setColabFilter={setColabFilter}
                sortBy={sortBy}
                setSortBy={setSortBy}
                onResetFilters={handleResetFilters}
                hasActiveFilters={hasActiveFilters}
                processesList={qaProcesses}
                collaboratorsList={collaboratorsList}
                totalFiltered={filteredAudits.length}
                onExportCsv={handleExportCsv}
            />

            {/* Painel de Métricas e Indicadores Rápidos */}
            <AuditMetrics stats={dashboardStats} targetRate={80} />

            {/* Linha Analítica: Distribuição (Gráfico Donut) e Ranking de Conformidade */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-6 shrink-0">
                {/* Gráfico de Distribuição Donut (4 colunas no desktop) */}
                <div className="lg:col-span-4 bg-surface p-5 rounded-3xl border border-subtle shadow-xs flex flex-col justify-between">
                    <div className="flex items-center justify-between pb-3 border-b border-subtle">
                        <h3 className="text-xs font-bold text-secondary-hub uppercase tracking-wider flex items-center gap-1.5">
                            <PieIcon className="w-4 h-4 text-secondary-hub" />
                            Distribuição dos Resultados
                        </h3>
                        <span className="text-[10px] font-mono font-bold text-muted-hub">
                            {dashboardStats.total} avaliações
                        </span>
                    </div>

                    <div className="min-h-56 py-3 my-auto flex items-center justify-center">
                        {dashboardStats.total === 0 ? (
                            <div className="text-center text-muted-hub text-xs">
                                Sem dados no período filtrado.
                            </div>
                        ) : (
                            <DonutChart
                                data={pieData}
                                centerValue={`${dashboardStats.taxa}%`}
                                centerLabel="conformidade"
                            />
                        )}
                    </div>

                    {/* Rodapé do Card do Gráfico */}
                    <div className="pt-2 border-t border-subtle flex justify-between text-xs">
                        <span className="text-secondary-hub">Aproveitamento Global:</span>
                        <span className={`font-black font-mono ${
                            parseFloat(dashboardStats.taxa) >= 80 ? 'text-emerald-600' : 'text-amber-600'
                        }`}>
                            {dashboardStats.taxa}% de conformidade
                        </span>
                    </div>
                </div>

                {/* Ranking de Conformidade dos Colaboradores (8 colunas no desktop) */}
                <div className="lg:col-span-8">
                    <AuditRanking rankingData={rankingData} targetRate={80} />
                </div>
            </div>

            {/* Tabela de Auditorias Completa com Paginação */}
            <AuditTable
                audits={filteredAudits}
                collaboratorsMap={collaboratorsMap}
                onView={handleOpenViewModal}
                onEdit={handleOpenEditModal}
                onDelete={(id) => setDeletingId(id)}
            />

            {/* Modal de Nova / Editar Auditoria */}
            <AuditFormModal
                isOpen={isFormModalOpen}
                onClose={() => { setIsFormModalOpen(false); setEditingAudit(null); }}
                auditToEdit={editingAudit}
                collaboratorsList={collaboratorsList}
                qaProcesses={qaProcesses}
                existingAudits={audits}
                onSave={handleSaveAudit}
                isSaving={saving}
            />

            {/* Modal de Detalhes da Auditoria */}
            <AuditDetailsModal
                isOpen={isDetailsModalOpen}
                onClose={() => { setIsDetailsModalOpen(false); setViewingAudit(null); }}
                audit={viewingAudit}
                collaboratorName={viewingAudit ? collaboratorsMap[viewingAudit.colabId] : ''}
                onEdit={(audit) => {
                    setIsDetailsModalOpen(false);
                    handleOpenEditModal(audit);
                }}
            />

            {/* Modal de Confirmação de Exclusão */}
            {deletingId && (
                <ModalFrame id="audit-delete-dialog-backdrop" className="fixed inset-0 bg-zinc-950/75 flex items-center justify-center p-4 z-[90] backdrop-blur-xs animate-in fade-in duration-150" onClose={() => setDeletingId(null)} label="Excluir auditoria" role="alertdialog">
                    <div 
                        id="audit-delete-dialog"
                        className="bg-surface rounded-2xl shadow-2xl w-full max-w-sm overflow-hidden text-center p-6 border border-subtle"
                    >
                        <div className="w-14 h-14 bg-red-100 text-red-600 rounded-2xl flex items-center justify-center mx-auto mb-4">
                            <AlertTriangle className="w-7 h-7" />
                        </div>
                        <h3 className="text-base font-bold text-primary-hub mb-1.5">
                            Excluir Registro de Auditoria?
                        </h3>
                        <p className="text-secondary-hub text-xs mb-6 leading-relaxed">
                            Esta ação removerá esta auditoria permanentemente do histórico e atualizará os índices de conformidade da equipe.
                        </p>
                        <div className="flex gap-2.5">
                            <button 
                                type="button"
                                onClick={() => setDeletingId(null)} 
                                className="flex-1 py-2.5 bg-subtle hover:bg-gray-200 text-secondary-hub rounded-xl font-bold text-xs transition-colors cursor-pointer"
                            >
                                Cancelar
                            </button>
                            <button 
                                type="button"
                                onClick={handleDeleteAudit} 
                                className="flex-1 text-white cursor-pointer btn-primary-std"
                            >
                                Sim, Excluir
                            </button>
                        </div>
                    </div>
                </ModalFrame>
            )}
        </div>
    );
}
