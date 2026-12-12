import React, { useState, useEffect, useMemo } from 'react';
import { isViewerOnly } from '../services/rbac';
import { 
    Calendar, LayoutGrid, ChevronLeft, ChevronRight, Save, 
    Loader2, Users, GripVertical, X, Plus, Search, 
    Coffee, AlertCircle, CheckCircle2, Clock, Filter,
    Sparkles, ArrowRight, UserCheck, CalendarDays, ShieldAlert,
    ChevronDown
} from 'lucide-react';
import { collection, doc, getDocs, setDoc } from 'firebase/firestore';
import { db } from '../services/firebase';
import { subscribeSharedCollection, subscribeSharedDocument } from '../services/dataCache';
import { useNotification } from '../context/NotificationContext';
import { getHolidaysForYear, holidayTooltip } from '../utils/holidays';
import { SCHEDULE_5X2_COLLECTION } from '../utils/schedule5x2';
import { deriveSundayDayOffs, mergeAutoDayOffs } from '../utils/sundayDayOff';
import { CYCLE_START, SCHEDULE_5X2_CYCLE_DOC, dropAssignmentsFrom, deriveCycleDayOffs } from '../utils/schedule5x2Cycle';

// Helper para obter dias do mês formatados em grade de calendário (com padding)
const getCalendarMatrix = (year, month) => {
    const firstDayOfMonth = new Date(year, month, 1);
    const lastDayOfMonth = new Date(year, month + 1, 0);
    
    const days = [];
    
    // Dias de preenchimento do mês anterior para alinhar ao domingo (0)
    const startDayOfWeek = firstDayOfMonth.getDay();
    for (let i = startDayOfWeek - 1; i >= 0; i--) {
        const prevDate = new Date(year, month, -i);
        days.push({
            date: prevDate,
            dateString: formatDateString(prevDate),
            dayNumber: prevDate.getDate(),
            isCurrentMonth: false,
            dayOfWeek: prevDate.getDay()
        });
    }
    
    // Dias do mês atual
    for (let d = 1; d <= lastDayOfMonth.getDate(); d++) {
        const date = new Date(year, month, d);
        days.push({
            date,
            dateString: formatDateString(date),
            dayNumber: d,
            isCurrentMonth: true,
            dayOfWeek: date.getDay()
        });
    }
    
    // Dias de preenchimento do próximo mês para fechar linhas completas de 7
    const remaining = (7 - (days.length % 7)) % 7;
    for (let i = 1; i <= remaining; i++) {
        const nextDate = new Date(year, month + 1, i);
        days.push({
            date: nextDate,
            dateString: formatDateString(nextDate),
            dayNumber: nextDate.getDate(),
            isCurrentMonth: false,
            dayOfWeek: nextDate.getDay()
        });
    }
    
    return days;
};

const formatDateString = (date) => {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
};

const MONTH_NAMES = [
    'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
    'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
];

const WEEK_DAYS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

const SHIFT_COLORS = {
    'Manhã I': 'bg-blue-50 text-blue-700 border-blue-200',
    'Manhã II': 'bg-sky-50 text-sky-700 border-sky-200',
    'Tarde I': 'bg-purple-50 text-purple-700 border-purple-200',
    'Tarde II': 'bg-violet-50 text-violet-700 border-violet-200',
    'Noturno': 'bg-amber-50 text-amber-800 border-amber-200',
    'Madrugada': 'bg-indigo-50 text-indigo-700 border-indigo-200',
    'default': 'bg-subtle text-secondary-hub border-subtle'
};

const getShiftBadgeClass = (shift) => {
    if (!shift) return SHIFT_COLORS.default;
    return SHIFT_COLORS[shift] || SHIFT_COLORS.default;
};

// Formata Nome e Sobrenome para exibição clara de colaboradores homônimos
const formatFirstAndLastName = (fullName) => {
    if (!fullName || typeof fullName !== 'string') return '';
    const parts = fullName.trim().split(/\s+/);
    if (parts.length <= 1) return parts[0] || '';

    const prepositions = ['de', 'da', 'do', 'dos', 'das', 'e'];
    if (parts.length >= 3 && prepositions.includes(parts[1].toLowerCase())) {
        return `${parts[0]} ${parts[1]} ${parts[2]}`;
    }
    return `${parts[0]} ${parts[1]}`;
};

export const DayOffSchedule = ({ readOnly = false }) => {
    const { showToast } = useNotification();
    const [currentDate, setCurrentDate] = useState(new Date());
    const [viewMode, setViewMode] = useState(() => (typeof window !== 'undefined' && window.innerWidth < 768 ? 'cards' : 'calendar')); // 'calendar' | 'cards' (no celular começa em cartões)
    const [sidebarOpen, setSidebarOpen] = useState(false); // lista de colaboradores recolhida por padrão
    const [cardsGroupBy, setCardsGroupBy] = useState('days'); // 'days' | 'collaborators'
    
    const [collaborators, setCollaborators] = useState([]);
    const [schedule, setSchedule] = useState({});
    const [sundayAssignments, setSundayAssignments] = useState({}); // plantão de domingo do mês (sunday_schedules)
    const [cycle, setCycle] = useState(null); // Escala 5x2 (schedule_5x2/cycle): fonte das folgas de 16/12 em diante
    const [originalSchedule, setOriginalSchedule] = useState({});
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [clearing, setClearing] = useState(false);
    
    // Drag & Drop
    const [draggedItem, setDraggedItem] = useState(null);
    const [dragOverDate, setDragOverDate] = useState(null);
    
    // Filtros e busca
    const [searchColab, setSearchColab] = useState('');
    const [selectedShiftFilter, setSelectedShiftFilter] = useState('all');
    
    // Modal de seleção rápida por clique (acessibilidade / mobile)
    const [quickAddDate, setQuickAddDate] = useState(null);
    const [quickAddSearch, setQuickAddSearch] = useState('');

    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    const documentId = `${year}-${String(month + 1).padStart(2, '0')}`;
    
    // Memoiza os feriados para os anos necessários na matriz de calendário
    const holidaysMap = useMemo(() => {
        const currentYearHolidays = getHolidaysForYear(year);
        const prevYearHolidays = month === 0 ? getHolidaysForYear(year - 1) : {};
        const nextYearHolidays = month === 11 ? getHolidaysForYear(year + 1) : {};
        return { ...prevYearHolidays, ...currentYearHolidays, ...nextYearHolidays };
    }, [year, month]);

    // Quantidade de feriados nacionais elegíveis a 100% H.E no mês atual
    const holidayOffsInMonth = useMemo(() => {
        return Object.values(holidaysMap).filter(h => {
            const hYear = h.date.getFullYear();
            const hMonth = h.date.getMonth();
            return hYear === year && hMonth === month && h.isEligibleHE100;
        }).length;
    }, [holidaysMap, year, month]);

    const calendarDays = useMemo(() => {
        return getCalendarMatrix(year, month);
    }, [year, month]);

    const isDirty = useMemo(() => {
        return JSON.stringify(schedule) !== JSON.stringify(originalSchedule);
    }, [schedule, originalSchedule]);

    // 1. Carrega colaboradores ativos via cache compartilhado
    useEffect(() => {
        const unsub = subscribeSharedCollection("collaborators", (items) => {
            const activeColabs = items
                .filter(c => c.active !== false && String(c.status || '').toLowerCase() !== 'inativo' && !isViewerOnly(c))
                .map(c => ({
                    id: c.id || c.firestoreId || c.uid,
                    name: c.name || c.email?.split('@')[0] || 'Colaborador',
                    shift: c.shift || 'Manhã I',
                    role: c.role || 'Operador',
                    photoURL: c.photoURL || c.photoUrl || null
                }))
                .sort((a, b) => a.name.localeCompare(b.name));
            setCollaborators(activeColabs);
        });

        return () => unsub();
    }, []);

    // 2. Carrega escala de folgas do mês via Firestore
    useEffect(() => {
        let isMounted = true;
        const unsub = subscribeSharedDocument("day_off_schedules", documentId, (docData) => {
            if (!isMounted) return;
            if (docData && docData.assignments) {
                setSchedule(docData.assignments);
                setOriginalSchedule(docData.assignments);
            } else {
                setSchedule({});
                setOriginalSchedule({});
            }
            setLoading(false);
        });

        // Timeout de segurança preventiva contra loop infinito de carregamento
        const safetyTimer = setTimeout(() => {
            if (isMounted) setLoading(false);
        }, 1200);

        return () => {
            isMounted = false;
            clearTimeout(safetyTimer);
            unsub();
        };
    }, [documentId]);

    // 2b. Plantão de domingo do mês: quem não está nele folga no domingo (automático, não é gravado)
    useEffect(() => {
        const unsub = subscribeSharedDocument("sunday_schedules", documentId, (docData) => {
            setSundayAssignments(docData?.assignments || {});
        });
        return () => unsub();
    }, [documentId]);

    // 2c. Ciclo 5x2: as folgas dele entram sozinhas a partir de 16/12
    useEffect(() => {
        const unsub = subscribeSharedDocument(SCHEDULE_5X2_COLLECTION, SCHEDULE_5X2_CYCLE_DOC, (docData) => setCycle(docData || null));
        return () => unsub();
    }, []);

    const effectiveSchedule = useMemo(() => {
        const auto = deriveSundayDayOffs({ year, month, sundayAssignments, collaborators });
        // A partir de 16/12/2026 as folgas vêm da Escala 5x2 (ciclo de 3 semanas): lançamentos manuais e de domingo
        // dessas datas não valem, e as folgas do ciclo entram automaticamente (só exibição, nada é gravado aqui)
        const legacy = dropAssignmentsFrom(mergeAutoDayOffs(schedule, auto), CYCLE_START).kept;
        return { ...legacy, ...deriveCycleDayOffs({ cycle, year, month, collaborators }) };
    }, [schedule, sundayAssignments, collaborators, cycle, year, month]);

    // Navegação de Meses
    const handlePrevMonth = () => {
        setCurrentDate(new Date(year, month - 1, 1));
    };

    const handleNextMonth = () => {
        setCurrentDate(new Date(year, month + 1, 1));
    };

    const handleCurrentMonth = () => {
        setCurrentDate(new Date());
    };

    // Contagem de folgas por colaborador no mês corrente
    const colabOffCountMap = useMemo(() => {
        const counts = {};
        Object.entries(effectiveSchedule).forEach(([dateStr, list]) => {
            if (dateStr.startsWith(documentId) && Array.isArray(list)) {
                list.forEach(c => {
                    counts[c.id] = (counts[c.id] || 0) + 1;
                });
            }
        });
        return counts;
    }, [effectiveSchedule, documentId]);

    // Total de folgas marcadas no mês
    const totalOffsInMonth = useMemo(() => {
        let total = 0;
        Object.entries(effectiveSchedule).forEach(([dateStr, list]) => {
            if (dateStr.startsWith(documentId) && Array.isArray(list)) {
                total += list.length;
            }
        });
        return total;
    }, [effectiveSchedule, documentId]);

    // Colaboradores filtrados na barra lateral
    const filteredCollaborators = useMemo(() => {
        return collaborators.filter(c => {
            const matchesName = c.name.toLowerCase().includes(searchColab.toLowerCase());
            const matchesShift = selectedShiftFilter === 'all' || c.shift === selectedShiftFilter;
            return matchesName && matchesShift;
        });
    }, [collaborators, searchColab, selectedShiftFilter]);

    // --- SALVAR NO FIRESTORE ---
    const handleSave = async () => {
        if (readOnly) return;
        setSaving(true);
        try {
            // Sem merge: com { merge: true } o Firestore mescla o mapa "assignments" chave a chave,
            // então um dia que ficou sem ninguém (chave removida do objeto) nunca era apagado
            // no servidor e a folga reaparecia depois de salvar.
            await setDoc(doc(db, "day_off_schedules", documentId), {
                month: documentId,
                assignments: schedule,
                totalOffs: Object.entries(schedule).reduce((n, [d, l]) => n + (d.startsWith(documentId) && Array.isArray(l) ? l.length : 0), 0),
                updatedAt: new Date()
            });
            
            setOriginalSchedule(schedule);
            showToast("Escala de folgas salva com sucesso!", "success");
        } catch (err) {
            console.error("Erro ao salvar folgas:", err);
            showToast("Erro ao salvar escala de folgas.", "error");
        } finally {
            setSaving(false);
        }
    };

    // --- DRAG & DROP HANDLERS ---
    const handleDragStart = (e, colab, sourceDate) => {
        if (readOnly) return;
        setDraggedItem({ colab, sourceDate });
        e.dataTransfer.effectAllowed = "move";
        e.dataTransfer.setData("text/plain", JSON.stringify({ colab, sourceDate }));
        setTimeout(() => {
            if (e.target) e.target.style.opacity = '0.4';
        }, 0);
    };

    const handleDragEnd = (e) => {
        if (readOnly) return;
        if (e.target) e.target.style.opacity = '1';
        setDraggedItem(null);
        setDragOverDate(null);
    };

    const handleDragOver = (e, dateString) => {
        if (readOnly) return;
        e.preventDefault();
        e.dataTransfer.dropEffect = "move";
        if (dragOverDate !== dateString) {
            setDragOverDate(dateString);
        }
    };

    const handleDragLeave = () => {
        if (readOnly) return;
        setDragOverDate(null);
    };

    const handleDrop = (e, targetDate) => {
        if (readOnly) return;
        e.preventDefault();
        setDragOverDate(null);

        if (!draggedItem) return;
        const { colab, sourceDate } = draggedItem;

        if (sourceDate === targetDate) return;
        if (targetDate >= CYCLE_START) { showToast('A partir de 16/12 as folgas vêm da Escala 5x2 e entram automaticamente.', 'info'); return; }

        setSchedule(prev => {
            const next = { ...prev };
            
            // Se veio de outro dia, remove da origem
            if (sourceDate && next[sourceDate]) {
                next[sourceDate] = next[sourceDate].filter(c => c.id !== colab.id);
            }

            // Adiciona no dia de destino se já não estiver
            if (!next[targetDate]) {
                next[targetDate] = [];
            }
            if (!next[targetDate].some(c => c.id === colab.id)) {
                next[targetDate] = [...next[targetDate], colab];
            }

            return next;
        });
    };

    // Adição rápida via clique (modal/dropdown)
    const handleAddColabToDate = (colab, targetDate) => {
        if (readOnly || !targetDate || !colab) return;
        if (targetDate >= CYCLE_START) { showToast('A partir de 16/12 as folgas vêm da Escala 5x2 e entram automaticamente.', 'info'); setQuickAddDate(null); return; }
        setSchedule(prev => {
            const next = { ...prev };
            if (!next[targetDate]) next[targetDate] = [];
            if (!next[targetDate].some(c => c.id === colab.id)) {
                next[targetDate] = [...next[targetDate], colab];
            }
            return next;
        });
        setQuickAddDate(null);
    };

    // Remoção de folga
    const handleRemoveOff = (dateString, colabId) => {
        if (readOnly) return;
        setSchedule(prev => {
            const next = { ...prev };
            if (next[dateString]) {
                next[dateString] = next[dateString].filter(c => c.id !== colabId);
                if (next[dateString].length === 0) {
                    delete next[dateString];
                }
            }
            return next;
        });
    };

    // Apaga os lançamentos de 16/12/2026 em diante em todos os meses; o que vem até 15/12 fica intacto
    const handleClearFromCycle = async () => {
        if (readOnly || clearing) return;
        if (!window.confirm('Apagar todas as folgas lançadas de 16/12/2026 em diante nesta escala? As folgas até 15/12 continuam como estão. Esta ação não pode ser desfeita.')) return;
        setClearing(true);
        try {
            const snap = await getDocs(collection(db, 'day_off_schedules'));
            let removedTotal = 0;
            for (const d of snap.docs) {
                const data = d.data();
                const { kept, removed } = dropAssignmentsFrom(data.assignments || {}, CYCLE_START);
                if (removed === 0 && Object.keys(kept).length === Object.keys(data.assignments || {}).length) continue;
                removedTotal += removed;
                // Sem merge: o mapa novo substitui o antigo, senão as datas apagadas reapareceriam
                await setDoc(doc(db, 'day_off_schedules', d.id), {
                    ...data,
                    assignments: kept,
                    totalOffs: Object.values(kept).reduce((n, l) => n + (Array.isArray(l) ? l.length : 0), 0),
                    updatedAt: new Date()
                });
            }
            setSchedule(prev => dropAssignmentsFrom(prev, CYCLE_START).kept);
            setOriginalSchedule(prev => dropAssignmentsFrom(prev, CYCLE_START).kept);
            showToast(removedTotal ? `${removedTotal} folga(s) de 16/12 em diante removida(s).` : 'Não havia folgas lançadas de 16/12 em diante.', 'success');
        } catch (err) {
            console.error('Erro ao limpar folgas a partir de 16/12:', err);
            showToast('Não foi possível limpar as folgas. Tente novamente.', 'error');
        } finally {
            setClearing(false);
        }
    };

    const todayString = formatDateString(new Date());

    return (
        <div className="flex-1 flex flex-col h-full bg-subtle overflow-hidden">
            {/* BARRA SUPERIOR DE COMANDOS */}
            <div className="bg-surface border-b border-subtle px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-3 shrink-0 shadow-2xs">
                <div className="flex items-center gap-3">
                    <div>
                        <div className="flex items-center gap-2 mb-1 text-xs font-semibold text-rose-500 uppercase tracking-wider">
    <Coffee className="w-3.5 h-3.5" />
    <span>Escalas &amp; Folgas</span>
</div>
<div className="flex flex-wrap items-center gap-2">
                            <h1 className="font-brand text-2xl sm:text-3xl font-bold text-primary-hub tracking-tight">
                                Escala de Folgas
                            </h1>
                            <span className="text-xs px-2 py-0.5 rounded-full font-bold bg-subtle text-secondary-hub border border-subtle">
                                {MONTH_NAMES[month]} {year}
                            </span>
                            {totalOffsInMonth > 0 && (
                                <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-red-100 text-red-700 border border-red-200">
                                    {totalOffsInMonth} {totalOffsInMonth === 1 ? 'folga programada' : 'folgas programadas'}
                                </span>
                            )}
                            {holidayOffsInMonth > 0 && (
                                <span 
                                    className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 border border-amber-300 flex items-center gap-1 shadow-2xs" 
                                    title={`${holidayOffsInMonth} feriado(s) nacional(is) com 100% H.E em ${MONTH_NAMES[month]}`}
                                >
                                    <Sparkles className="w-3 h-3 text-amber-600" />
                                    {holidayOffsInMonth} {holidayOffsInMonth === 1 ? 'feriado 100% H.E' : 'feriados 100% H.E'}
                                </span>
                            )}
                        </div>
                        <p className="text-xs text-secondary-hub hidden sm:block">
                            Arraste os colaboradores ativos para os dias do mês ou clique em + para atribuir folgas. De 16/12 em diante as folgas entram sozinhas, vindas da Escala 5x2 (ciclo de 3 semanas).
                        </p>
                    </div>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                    {!readOnly && (
                        <button
                            type="button"
                            onClick={handleClearFromCycle}
                            disabled={clearing}
                            className="px-3 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer bg-subtle text-rose-600 border-rose-300 hover:bg-rose-50 disabled:opacity-50"
                            title="Remove as folgas lançadas de 16/12/2026 em diante (as anteriores ficam)"
                        >
                            {clearing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <X className="w-3.5 h-3.5" />}
                            <span>Limpar de 16/12 em diante</span>
                        </button>
                    )}

                    {/* Mostrar/ocultar lista de colaboradores (usada para adicionar folgas) */}
                    {!readOnly && (
                        <button
                            type="button"
                            onClick={() => setSidebarOpen(v => !v)}
                            aria-pressed={sidebarOpen}
                            className={`px-3 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                                sidebarOpen
                                    ? 'bg-red-600 text-white border-red-500'
                                    : 'bg-subtle text-secondary-hub border-subtle hover:text-primary-hub'
                            }`}
                            title={sidebarOpen ? 'Recolher lista de colaboradores' : 'Mostrar colaboradores para adicionar folgas'}
                        >
                            <Users className="w-3.5 h-3.5" />
                            <span>Colaboradores</span>
                        </button>
                    )}

                    {/* Seletor de Modo de Visualização (Calendário x Cards) */}
                    <div className="flex items-center bg-subtle p-0.5 rounded-xl border border-subtle text-xs font-bold">
                        <button
                            type="button"
                            onClick={() => setViewMode('calendar')}
                            className={`px-3 py-1.5 rounded-lg flex items-center gap-1.5 transition-all cursor-pointer ${
                                viewMode === 'calendar'
                                    ? 'bg-surface text-primary-hub shadow-xs font-black'
                                    : 'text-secondary-hub hover:text-primary-hub'
                            }`}
                        >
                            <Calendar className="w-3.5 h-3.5" />
                            <span>Calendário</span>
                        </button>
                        <button
                            type="button"
                            onClick={() => setViewMode('cards')}
                            className={`px-3 py-1.5 rounded-lg flex items-center gap-1.5 transition-all cursor-pointer ${
                                viewMode === 'cards'
                                    ? 'bg-surface text-primary-hub shadow-xs font-black'
                                    : 'text-secondary-hub hover:text-primary-hub'
                            }`}
                        >
                            <LayoutGrid className="w-3.5 h-3.5" />
                            <span>Cards</span>
                        </button>
                    </div>

                    {/* Navegador de Mês e Seletor Dropdown */}
                    <div className="flex items-center gap-1.5">
                        <div className="flex items-center bg-subtle p-0.5 rounded-xl border border-subtle">
                            <button
                                type="button"
                                onClick={handlePrevMonth}
                                className="p-1.5 hover:bg-surface rounded-lg text-secondary-hub hover:text-primary-hub transition-colors cursor-pointer"
                                title="Mês Anterior"
                                aria-label="Mês Anterior"
                            >
                                <ChevronLeft className="w-4 h-4" />
                            </button>
                            <div className="relative flex items-center">
                                <select
                                    value={`${year}-${month}`}
                                    onChange={(e) => {
                                        const [y, m] = e.target.value.split('-').map(Number);
                                        setCurrentDate(new Date(y, m, 1));
                                    }}
                                    aria-label="Mês e Ano Selecionados"
                                    className="appearance-none bg-transparent pl-3 pr-6 py-1 text-xs font-black text-primary-hub capitalize cursor-pointer focus:outline-none"
                                >
                                    {[-1, 0, 1].flatMap((yearOffset) => {
                                        const targetYear = new Date().getFullYear() + yearOffset;
                                        return MONTH_NAMES.map((name, idx) => (
                                            <option key={`${targetYear}-${idx}`} value={`${targetYear}-${idx}`}>
                                                {name} {targetYear}
                                            </option>
                                        ));
                                    })}
                                </select>
                                <ChevronDown className="w-3.5 h-3.5 text-secondary-hub absolute right-1.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                            </div>
                            <button
                                type="button"
                                onClick={handleNextMonth}
                                className="p-1.5 hover:bg-surface rounded-lg text-secondary-hub hover:text-primary-hub transition-colors cursor-pointer"
                                title="Próximo Mês"
                                aria-label="Próximo Mês"
                            >
                                <ChevronRight className="w-4 h-4" />
                            </button>
                        </div>

                        {/* Botão de Ação Separado: Retornar ao Mês Atual ("Hoje") */}
                        <button
                            type="button"
                            onClick={handleCurrentMonth}
                            className="px-2.5 py-1.5 text-xs font-bold text-secondary-hub hover:text-primary-hub bg-subtle hover:bg-surface rounded-xl border border-subtle transition-all cursor-pointer shadow-2xs hover:shadow-xs"
                            title="Ir para o mês atual"
                            aria-label="Ir para o mês atual"
                        >
                            Hoje
                        </button>
                    </div>

                    {/* Botão de Salvar Alterações */}
                    {!readOnly && (
                        <button
                            type="button"
                            onClick={handleSave}
                            disabled={saving || !isDirty}
                            className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 shadow-xs transition-all cursor-pointer ${
                                isDirty
                                    ? 'bg-red-600 hover:bg-red-700 text-white animate-pulse'
                                    : 'bg-subtle text-muted-hub cursor-not-allowed border border-subtle'
                            }`}
                        >
                            {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                            <span>{saving ? 'Salvando...' : isDirty ? 'Salvar Folgas' : 'Salvo'}</span>
                        </button>
                    )}
                </div>
            </div>

            {/* CORPO PRINCIPAL COM SIDEBAR ARRASTÁVEL E CONTEÚDO */}
            <div className="flex-1 flex overflow-hidden">
                {/* 1. BARRA LATERAL: COLABORADORES ATIVOS (DRAGGABLE) */}
                {!readOnly && sidebarOpen && (
                    <aside className="w-64 sm:w-72 bg-surface border-r border-subtle flex flex-col shrink-0 overflow-hidden shadow-xs z-10">
                        <div className="p-3.5 border-b border-subtle space-y-2.5 bg-gray-50/50">
                            <div className="flex items-center justify-between">
                                <span className="text-xs font-black uppercase tracking-wider text-secondary-hub flex items-center gap-1.5">
                                    <Users className="w-3.5 h-3.5 text-red-600" />
                                    Colaboradores Ativos ({collaborators.length})
                                </span>
                            </div>

                            {/* Campo de Busca */}
                            <div className="relative">
                                <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-hub" />
                                <input
                                    type="text"
                                    value={searchColab}
                                    onChange={(e) => setSearchColab(e.target.value)}
                                    placeholder="Buscar pelo nome..."
                                    className="w-full pl-8 pr-3 py-1.5 text-xs bg-surface border border-subtle rounded-lg focus:outline-none focus:ring-1 focus:ring-red-500 font-medium"
                                />
                            </div>

                            {/* Filtro por Turno */}
                            <select
                                value={selectedShiftFilter}
                                onChange={(e) => setSelectedShiftFilter(e.target.value)}
                                className="w-full py-1 px-2 text-xs bg-surface border border-subtle rounded-lg text-secondary-hub font-semibold focus:outline-none focus:ring-1 focus:ring-red-500 cursor-pointer"
                            >
                                <option value="all">Todos os Turnos</option>
                                <option value="Manhã I">Manhã I</option>
                                <option value="Manhã II">Manhã II</option>
                                <option value="Tarde I">Tarde I</option>
                                <option value="Tarde II">Tarde II</option>
                                <option value="Noturno">Noturno</option>
                                <option value="Madrugada">Madrugada</option>
                            </select>
                        </div>

                        {/* Lista de Colaboradores Arrastáveis */}
                        <div className="flex-1 overflow-y-auto p-2 space-y-1.5 scrollbar-thin">
                            {filteredCollaborators.length === 0 ? (
                                <div className="p-6 text-center text-xs text-muted-hub">
                                    Nenhum colaborador encontrado
                                </div>
                            ) : (
                                filteredCollaborators.map(colab => {
                                    const offCount = colabOffCountMap[colab.id] || 0;
                                    return (
                                        <div
                                            key={colab.id}
                                            draggable={!readOnly}
                                            onDragStart={(e) => handleDragStart(e, colab, null)}
                                            onDragEnd={handleDragEnd}
                                            className="colab-card p-2 bg-surface hover:bg-red-50/40 rounded-xl border border-subtle hover:border-red-300 shadow-2xs cursor-grab active:cursor-grabbing transition-all flex items-center justify-between gap-2 group select-none"
                                        >
                                            <div className="flex items-center gap-2 min-w-0">
                                                <GripVertical className="w-3.5 h-3.5 text-muted-hub group-hover:text-red-500 shrink-0" />
                                                <div className="colab-avatar w-7 h-7 rounded-lg bg-red-100 text-red-700 font-black text-xs flex items-center justify-center shrink-0 overflow-hidden border border-red-200">
                                                    {colab.photoURL ? (
                                                        <img src={colab.photoURL} alt={colab.name} className="w-full h-full object-cover" />
                                                    ) : (
                                                        colab.name.charAt(0).toUpperCase()
                                                    )}
                                                </div>
                                                <div className="min-w-0">
                                                    <p className="text-xs font-bold text-primary-hub truncate leading-tight group-hover:text-red-700">
                                                        {colab.name}
                                                    </p>
                                                    <span className={`shift-tag inline-block text-[10px] font-semibold px-1.5 py-0.2 rounded border ${getShiftBadgeClass(colab.shift)}`}>
                                                        {colab.shift}
                                                    </span>
                                                </div>
                                            </div>

                                            {/* Badge de Folgas no Mês */}
                                            <span 
                                                className={`text-[10px] font-mono font-bold px-1.5 py-0.5 rounded-full shrink-0 ${
                                                    offCount > 0 
                                                        ? 'off-badge bg-amber-100 text-amber-800 border border-amber-200' 
                                                        : 'bg-subtle text-secondary-hub'
                                                }`}
                                                title={`${offCount} folga(s) agendada(s) em ${MONTH_NAMES[month]}`}
                                            >
                                                {offCount}d
                                            </span>
                                        </div>
                                    );
                                })
                            )}
                        </div>
                    </aside>
                )}

                {/* 2. ÁREA DE VISUALIZAÇÃO: CALENDÁRIO OU CARDS */}
                <main className="flex-1 overflow-y-auto p-4 sm:p-6 bg-subtle flex flex-col">
                    {loading ? (
                        <div className="flex-1 flex flex-col items-center justify-center p-12">
                            <Loader2 className="w-8 h-8 text-red-600 animate-spin mb-3" />
                            <span className="text-xs font-bold text-secondary-hub">Carregando escala de folgas...</span>
                        </div>
                    ) : viewMode === 'calendar' ? (
                        /* ======================================================== */
                        /* MODO 1: ESTILO CALENDÁRIO                                 */
                        /* ======================================================== */
                        <div className="overflow-x-auto flex-1">
                          <div className="min-w-[760px] flex flex-col gap-2">
                            {/* Cabeçalho dos Dias da Semana */}
                            <div className="grid grid-cols-7 gap-2 text-center text-xs font-black uppercase tracking-wider text-secondary-hub select-none">
                                {WEEK_DAYS.map((day, idx) => (
                                    <div key={day} className={idx === 0 || idx === 6 ? 'text-red-500' : ''}>
                                        {day}
                                    </div>
                                ))}
                            </div>

                            {/* Grade de Dias */}
                            <div className="grid grid-cols-7 gap-2">
                                {calendarDays.map((cell) => {
                                    const assigned = effectiveSchedule[cell.dateString] || [];
                                    const isToday = cell.dateString === todayString;
                                    const isDropTarget = dragOverDate === cell.dateString;
                                    const holiday = holidaysMap[cell.dateString];
                                    // Feriados nacionais que caem de segunda a sábado recebem destaque de 100% H.E (domingos mantêm padrão)
                                    const isEligibleHoliday = Boolean(cell.isCurrentMonth && holiday && holiday.isEligibleHE100);

                                    return (
                                        <div
                                            key={cell.dateString}
                                            onDragOver={(e) => handleDragOver(e, cell.dateString)}
                                            onDragLeave={handleDragLeave}
                                            onDrop={(e) => handleDrop(e, cell.dateString)}
                                            title={isEligibleHoliday ? holidayTooltip(holiday) : undefined}
                                            aria-label={isEligibleHoliday ? `${cell.dayNumber} de ${MONTH_NAMES[month]} - ${holidayTooltip(holiday)}` : undefined}
                                            className={`aspect-square p-2 flex flex-col transition-all relative rounded-2xl border overflow-hidden ${
                                                !cell.isCurrentMonth
                                                    ? 'bg-gray-100/50 border-subtle text-muted-hub opacity-60'
                                                    : isDropTarget
                                                        ? 'ring-2 ring-red-500 border-red-300 bg-red-50/60 scale-[0.98]'
                                                        : isEligibleHoliday
                                                            ? 'bg-amber-50/80 border-amber-300 hover:border-amber-400 shadow-xs'
                                                            : isToday
                                                                ? 'bg-red-50/40 border-red-300 shadow-xs'
                                                                : 'bg-surface border-subtle shadow-xs hover:border-red-200'
                                            }`}
                                        >
                                            {/* Cabeçalho do Dia */}
                                            <div className="flex items-center justify-between mb-1.5 select-none">
                                                <div className="flex items-center gap-1.5 min-w-0">
                                                    <span
                                                        className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-black font-mono shrink-0 ${
                                                            isToday
                                                                ? 'bg-red-600 text-white shadow-xs'
                                                                : isEligibleHoliday
                                                                    ? 'bg-amber-400 text-amber-950 shadow-2xs font-black'
                                                                    : cell.isCurrentMonth
                                                                        ? 'text-primary-hub'
                                                                        : 'text-muted-hub'
                                                        }`}
                                                    >
                                                        {cell.dayNumber}
                                                    </span>

                                                    {isEligibleHoliday && (
                                                        <span 
                                                            className="inline-flex items-center gap-1 text-[10px] font-black px-1.5 py-0.5 rounded-md bg-amber-200 text-amber-900 border border-amber-300 shadow-2xs truncate cursor-help"
                                                            title={holidayTooltip(holiday)}
                                                        >
                                                            <Sparkles className="w-2.5 h-2.5 text-amber-700 shrink-0" />
                                                            <span className="truncate">100%</span>
                                                        </span>
                                                    )}
                                                </div>

                                                <div className="flex items-center gap-1 shrink-0">
                                                    {assigned.length > 0 && (
                                                        <span className="off-badge text-[10px] font-bold px-1.5 py-0.2 rounded-full bg-red-100 text-red-700 border border-red-200">
                                                            {assigned.length} {assigned.length === 1 ? 'folga' : 'folgas'}
                                                        </span>
                                                    )}
                                                    {!readOnly && cell.isCurrentMonth && (
                                                        <button
                                                            type="button"
                                                            onClick={() => {
                                                                setQuickAddDate(cell.dateString);
                                                                setQuickAddSearch('');
                                                            }}
                                                            className="w-5 h-5 rounded-md hover:bg-gray-200 text-muted-hub hover:text-secondary-hub flex items-center justify-center transition-colors cursor-pointer"
                                                            title="Adicionar colaborador nesta folga"
                                                            aria-label={`Adicionar folga em ${cell.dayNumber} de ${MONTH_NAMES[month]}`}
                                                        >
                                                            <Plus className="w-3.5 h-3.5" />
                                                        </button>
                                                    )}
                                                </div>
                                            </div>

                                            {/* Tag informativa do feriado elegível */}
                                            {isEligibleHoliday && (
                                                <div 
                                                    className="mb-1 px-1.5 py-0.5 rounded text-[10px] font-bold text-amber-900 bg-amber-100/90 border border-amber-200 truncate select-none shadow-2xs"
                                                    title={holidayTooltip(holiday)}
                                                >
                                                    {holiday.name}
                                                </div>
                                            )}

                                            {/* Lista de Colaboradores de Folga no Dia */}
                                            <div className="flex-1 space-y-1 overflow-y-auto min-h-0 scrollbar-hide">
                                                {assigned.map((colab) => (
                                                    <div
                                                        key={colab.id}
                                                        draggable={!readOnly && !colab.auto}
                                                        onDragStart={(e) => handleDragStart(e, colab, cell.dateString)}
                                                        onDragEnd={handleDragEnd}
                                                        className="colab-chip px-2 py-1 rounded-lg bg-subtle border border-subtle text-primary-hub hover:border-red-300 hover:bg-red-50/50 flex items-center justify-between gap-1 shadow-2xs group text-[11px] cursor-grab active:cursor-grabbing transition-all select-none"
                                                    >
                                                        <div className="flex items-center gap-1.5 truncate">
                                                            <div className="colab-avatar w-4 h-4 rounded-full bg-red-100 text-red-600 font-bold text-[9px] flex items-center justify-center shrink-0">
                                                                {colab.name.charAt(0).toUpperCase()}
                                                            </div>
                                                            <span 
                                                                className="font-bold truncate text-primary-hub group-hover:text-red-700"
                                                                title={colab.name}
                                                            >
                                                                {formatFirstAndLastName(colab.name)}
                                                            </span>
                                                        </div>

                                                        {colab.auto && (
                                                            <span className="text-[9px] font-black px-1 rounded bg-sky-100 text-sky-800 border border-sky-200 shrink-0" title={colab.cycle ? (colab.holiday ? 'Feriado da Escala 5x2' : 'Folga fixa da Escala 5x2 (ciclo de 3 semanas)') : 'Folga automática: não está no plantão deste domingo'}>{colab.cycle ? '5x2' : 'Auto'}</span>
                                                        )}

                                                        {!readOnly && !colab.auto && (
                                                            <button
                                                                type="button"
                                                                onClick={(e) => {
                                                                    e.stopPropagation();
                                                                    handleRemoveOff(cell.dateString, colab.id);
                                                                }}
                                                                className="text-muted-hub hover:text-red-600 rounded p-0.5 opacity-60 group-hover:opacity-100 transition-opacity cursor-pointer shrink-0"
                                                                title={`Remover folga de ${colab.name}`}
                                                            >
                                                                <X className="w-3 h-3" />
                                                            </button>
                                                        )}
                                                    </div>
                                                ))}

                                                {assigned.length === 0 && cell.isCurrentMonth && (
                                                    <div className="h-full flex items-center justify-center text-[10px] text-muted-hub font-medium select-none">
                                                        Sem folgas
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                          </div>
                        </div>
                    ) : (
                        /* ======================================================== */
                        /* MODO 2: ESTILO DE CARDS                                   */
                        /* ======================================================== */
                        <div className="space-y-4">
                            {/* Barra de Filtro de Cards */}
                            <div className="flex items-center justify-between flex-wrap gap-2 bg-surface p-3 rounded-2xl border border-subtle shadow-2xs">
                                <div className="flex items-center gap-2">
                                    <span className="text-xs font-bold text-secondary-hub">Agrupar cards por:</span>
                                    <div className="flex bg-subtle p-0.5 rounded-lg border border-subtle text-xs font-bold">
                                        <button
                                            type="button"
                                            onClick={() => setCardsGroupBy('days')}
                                            className={`px-3 py-1 rounded-md transition-all cursor-pointer ${
                                                cardsGroupBy === 'days'
                                                    ? 'bg-surface text-primary-hub shadow-xs font-black'
                                                    : 'text-secondary-hub hover:text-primary-hub'
                                            }`}
                                        >
                                            Dias com Folga
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => setCardsGroupBy('collaborators')}
                                            className={`px-3 py-1 rounded-md transition-all cursor-pointer ${
                                                cardsGroupBy === 'collaborators'
                                                    ? 'bg-surface text-primary-hub shadow-xs font-black'
                                                    : 'text-secondary-hub hover:text-primary-hub'
                                            }`}
                                        >
                                            Por Colaborador
                                        </button>
                                    </div>
                                </div>

                                <div className="text-xs text-secondary-hub font-medium">
                                    Total de <strong>{totalOffsInMonth}</strong> folgas programadas para {MONTH_NAMES[month]}
                                </div>
                            </div>

                            {/* Cards Agrupados por Dias */}
                            {cardsGroupBy === 'days' ? (
                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5">
                                    {calendarDays
                                        .filter(cell => cell.isCurrentMonth && (effectiveSchedule[cell.dateString]?.length > 0 || cell.dateString === todayString || holidaysMap[cell.dateString]?.isEligibleHE100))
                                        .map((cell) => {
                                            const assigned = effectiveSchedule[cell.dateString] || [];
                                            const isToday = cell.dateString === todayString;
                                            const isDropTarget = dragOverDate === cell.dateString;
                                            const holiday = holidaysMap[cell.dateString];
                                            const isEligibleHoliday = Boolean(holiday?.isEligibleHE100);

                                            return (
                                                <div
                                                    key={cell.dateString}
                                                    onDragOver={(e) => handleDragOver(e, cell.dateString)}
                                                    onDragLeave={handleDragLeave}
                                                    onDrop={(e) => handleDrop(e, cell.dateString)}
                                                    title={isEligibleHoliday ? holidayTooltip(holiday) : undefined}
                                                    aria-label={isEligibleHoliday ? `${cell.dayNumber} de ${MONTH_NAMES[month]} - ${holidayTooltip(holiday)}` : undefined}
                                                    className={`bg-surface rounded-2xl border p-4 shadow-xs flex flex-col justify-between transition-all ${
                                                        isDropTarget
                                                            ? 'border-red-500 ring-2 ring-red-400/40 bg-red-50/30'
                                                            : isEligibleHoliday
                                                                ? 'border-amber-300 bg-amber-50/30 hover:border-amber-400'
                                                                : isToday
                                                                    ? 'border-red-300 ring-1 ring-red-200'
                                                                    : 'border-subtle hover:border-gray-300'
                                                    }`}
                                                >
                                                    <div>
                                                        {/* Header do Card */}
                                                        <div className="flex items-center justify-between pb-3 border-b border-subtle">
                                                            <div className="flex items-center gap-2">
                                                                <span className={`w-8 h-8 rounded-xl font-mono font-black text-sm flex items-center justify-center border ${
                                                                    isEligibleHoliday
                                                                        ? 'bg-amber-200 text-amber-950 border-amber-300'
                                                                        : 'bg-subtle text-primary-hub border-subtle'
                                                                }`}>
                                                                    {cell.dayNumber}
                                                                </span>
                                                                <div>
                                                                    <p className="text-xs font-black text-primary-hub capitalize flex items-center gap-1.5">
                                                                        <span>{cell.date.toLocaleDateString('pt-BR', { weekday: 'long' })}</span>
                                                                        {isEligibleHoliday && (
                                                                            <span className="text-[10px] font-black px-1.5 py-0.2 rounded bg-amber-200 text-amber-900 border border-amber-300">
                                                                                100% H.E
                                                                            </span>
                                                                        )}
                                                                    </p>
                                                                    <p className="text-[11px] text-muted-hub font-mono">
                                                                        {cell.dateString} {isToday && '• Hoje'} {isEligibleHoliday && `• ${holiday.name}`}
                                                                    </p>
                                                                </div>
                                                            </div>

                                                            <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-red-100 text-red-700 border border-red-200">
                                                                {assigned.length} {assigned.length === 1 ? 'folga' : 'folgas'}
                                                            </span>
                                                        </div>

                                                        {/* Lista de Colaboradores no Card */}
                                                        <div className="pt-3 space-y-2">
                                                            {assigned.map((colab) => (
                                                                <div
                                                                    key={colab.id}
                                                                    draggable={!readOnly && !colab.auto}
                                                                    onDragStart={(e) => handleDragStart(e, colab, cell.dateString)}
                                                                    onDragEnd={handleDragEnd}
                                                                    className="colab-chip p-2 rounded-xl bg-subtle border border-subtle hover:border-red-300 hover:bg-red-50/30 flex items-center justify-between gap-2 transition-all cursor-grab active:cursor-grabbing group shadow-2xs"
                                                                >
                                                                    <div className="flex items-center gap-2 min-w-0">
                                                                        <div className="colab-avatar w-6 h-6 rounded-lg bg-red-100 text-red-700 font-bold text-xs flex items-center justify-center shrink-0">
                                                                            {colab.name.charAt(0).toUpperCase()}
                                                                        </div>
                                                                        <div className="min-w-0">
                                                                            <p className="text-xs font-bold text-primary-hub truncate">
                                                                                {colab.name}
                                                                            </p>
                                                                            <span className={`text-[9px] font-semibold px-1 py-0.2 rounded border ${getShiftBadgeClass(colab.shift)}`}>
                                                                                {colab.shift}
                                                                            </span>
                                                                        </div>
                                                                    </div>

                                                                    {colab.auto && (
                                                                        <span className="text-[9px] font-black px-1 rounded bg-sky-100 text-sky-800 border border-sky-200 shrink-0" title={colab.cycle ? (colab.holiday ? 'Feriado da Escala 5x2' : 'Folga fixa da Escala 5x2 (ciclo de 3 semanas)') : 'Folga automática: não está no plantão deste domingo'}>{colab.cycle ? '5x2' : 'Auto'}</span>
                                                                    )}

                                                                    {!readOnly && !colab.auto && (
                                                                        <button
                                                                            type="button"
                                                                            onClick={() => handleRemoveOff(cell.dateString, colab.id)}
                                                                            className="text-muted-hub hover:text-red-600 p-1 rounded-md opacity-60 group-hover:opacity-100 transition-opacity cursor-pointer shrink-0"
                                                                            title={`Remover ${colab.name}`}
                                                                        >
                                                                            <X className="w-3.5 h-3.5" />
                                                                        </button>
                                                                    )}
                                                                </div>
                                                            ))}

                                                            {assigned.length === 0 && (
                                                                <div className="p-4 text-center text-xs text-muted-hub italic border border-dashed border-subtle rounded-xl">
                                                                    Arraste colaboradores aqui para marcar folga
                                                                </div>
                                                            )}
                                                        </div>
                                                    </div>

                                                    {/* Rodapé do Card com Ação Rápida */}
                                                    {!readOnly && (
                                                        <div className="pt-3 mt-3 border-t border-subtle">
                                                            <button
                                                                type="button"
                                                                onClick={() => {
                                                                    setQuickAddDate(cell.dateString);
                                                                    setQuickAddSearch('');
                                                                }}
                                                                className="w-full py-1.5 text-xs font-bold text-secondary-hub hover:text-red-600 bg-subtle hover:bg-red-50 rounded-xl border border-subtle hover:border-red-200 transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                                                            >
                                                                <Plus className="w-3.5 h-3.5" />
                                                                <span>Adicionar Folga</span>
                                                            </button>
                                                        </div>
                                                    )}
                                                </div>
                                            );
                                        })}
                                </div>
                            ) : (
                                /* Cards Agrupados por Colaborador */
                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5">
                                    {collaborators.map((colab) => {
                                        const myOffDates = [];
                                        Object.entries(effectiveSchedule).forEach(([dateStr, list]) => {
                                            if (dateStr.startsWith(documentId) && Array.isArray(list) && list.some(c => c.id === colab.id)) {
                                                myOffDates.push(dateStr);
                                            }
                                        });
                                        myOffDates.sort();

                                        return (
                                            <div
                                                key={colab.id}
                                                className="bg-surface rounded-2xl border border-subtle p-4 shadow-xs flex flex-col justify-between hover:border-gray-300 transition-all"
                                            >
                                                <div>
                                                    <div className="flex items-center justify-between pb-3 border-b border-subtle">
                                                        <div className="flex items-center gap-2.5 min-w-0">
                                                            <div className="w-9 h-9 rounded-xl bg-red-100 text-red-700 font-black text-sm flex items-center justify-center shrink-0 border border-red-200">
                                                                {colab.photoURL ? (
                                                                    <img src={colab.photoURL} alt={colab.name} className="w-full h-full object-cover" />
                                                                ) : (
                                                                    colab.name.charAt(0).toUpperCase()
                                                                )}
                                                            </div>
                                                            <div className="min-w-0">
                                                                <p className="text-xs font-bold text-primary-hub truncate">
                                                                    {colab.name}
                                                                </p>
                                                                <span className={`text-[10px] font-semibold px-1.5 py-0.2 rounded border ${getShiftBadgeClass(colab.shift)}`}>
                                                                    {colab.shift}
                                                                </span>
                                                            </div>
                                                        </div>

                                                        <span className="text-xs font-mono font-bold px-2 py-0.5 rounded-full bg-red-100 text-red-700 border border-red-200">
                                                            {myOffDates.length}d
                                                        </span>
                                                    </div>

                                                    <div className="pt-3">
                                                        <p className="text-[11px] font-bold text-muted-hub uppercase tracking-wider mb-2">
                                                            Dias de Folga ({MONTH_NAMES[month]})
                                                        </p>
                                                        {myOffDates.length === 0 ? (
                                                            <p className="text-xs text-muted-hub italic py-2">
                                                                Nenhuma folga agendada
                                                            </p>
                                                        ) : (
                                                            <div className="flex flex-wrap gap-1.5">
                                                                {myOffDates.map(dStr => {
                                                                    const dayNum = dStr.split('-')[2];
                                                                    const offHoliday = holidaysMap[dStr];
                                                                    const isOffEligibleHE = Boolean(offHoliday?.isEligibleHE100);
                                                                    return (
                                                                        <span
                                                                            key={dStr}
                                                                            title={isOffEligibleHE ? holidayTooltip(offHoliday) : undefined}
                                                                            aria-label={isOffEligibleHE ? `Dia ${dayNum} - ${holidayTooltip(offHoliday)}` : undefined}
                                                                            className={`text-xs font-mono font-bold px-2.5 py-1 rounded-lg border flex items-center gap-1.5 shadow-2xs ${
                                                                                isOffEligibleHE
                                                                                    ? 'bg-amber-100 text-amber-900 border-amber-300'
                                                                                    : 'bg-subtle text-primary-hub border-subtle'
                                                                            }`}
                                                                        >
                                                                            <span>Dia {dayNum}</span>
                                                                            {isOffEligibleHE && (
                                                                                <span className="text-[9px] font-black px-1 rounded bg-amber-200 text-amber-950 border border-amber-300">
                                                                                    100% H.E
                                                                                </span>
                                                                            )}
                                                                            {(effectiveSchedule[dStr] || []).some(c => c.id === colab.id && c.auto) && (
                                                                                <span className="text-[9px] font-black px-1 rounded bg-sky-100 text-sky-800 border border-sky-200 shrink-0" title={colab.cycle ? (colab.holiday ? 'Feriado da Escala 5x2' : 'Folga fixa da Escala 5x2 (ciclo de 3 semanas)') : 'Folga automática: não está no plantão deste domingo'}>{colab.cycle ? '5x2' : 'Auto'}</span>
                                                                            )}
                                                                            {!readOnly && !(effectiveSchedule[dStr] || []).some(c => c.id === colab.id && c.auto) && (
                                                                                <button
                                                                                    type="button"
                                                                                    onClick={() => handleRemoveOff(dStr, colab.id)}
                                                                                    className="text-muted-hub hover:text-red-600 transition-colors cursor-pointer"
                                                                                >
                                                                                    <X className="w-3 h-3" />
                                                                                </button>
                                                                            )}
                                                                        </span>
                                                                    );
                                                                })}
                                                            </div>
                                                        )}
                                                    </div>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </div>
                    )}
                </main>
            </div>

            {/* MODAL DE ADIÇÃO RÁPIDA POR CLIQUE (QUICK ADD) */}
            {quickAddDate && (
                <div className="fixed inset-0 bg-black/50 backdrop-blur-xs flex items-center justify-center z-50 p-4">
                    <div className="bg-surface rounded-2xl max-w-sm w-full p-5 shadow-2xl border border-subtle flex flex-col max-h-[85vh]">
                        <div className="flex items-center justify-between pb-3 border-b border-subtle">
                            <div>
                                <h3 className="text-sm font-black text-primary-hub">
                                    Adicionar Folga
                                </h3>
                                <p className="text-xs text-secondary-hub font-mono">
                                    Data selecionada: <strong>{quickAddDate}</strong>
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setQuickAddDate(null)}
                                className="p-1 rounded-lg hover:bg-subtle text-muted-hub hover:text-secondary-hub cursor-pointer"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        </div>

                        <div className="my-3">
                            <div className="relative">
                                <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-hub" />
                                <input
                                    type="text"
                                    value={quickAddSearch}
                                    onChange={(e) => setQuickAddSearch(e.target.value)}
                                    placeholder="Filtrar colaboradores..."
                                    className="w-full pl-8 pr-3 py-1.5 text-xs bg-subtle border border-subtle rounded-lg focus:outline-none focus:ring-1 focus:ring-red-500"
                                    autoFocus
                                />
                            </div>
                        </div>

                        <div className="flex-1 overflow-y-auto space-y-1 pr-1 scrollbar-thin">
                            {collaborators
                                .filter(c => c.name.toLowerCase().includes(quickAddSearch.toLowerCase()))
                                .map(colab => {
                                    const isAlreadyAssigned = (effectiveSchedule[quickAddDate] || []).some(c => c.id === colab.id);
                                    return (
                                        <button
                                            key={colab.id}
                                            type="button"
                                            disabled={isAlreadyAssigned}
                                            onClick={() => handleAddColabToDate(colab, quickAddDate)}
                                            className={`w-full p-2 rounded-xl text-left flex items-center justify-between gap-2 transition-all ${
                                                isAlreadyAssigned
                                                    ? 'bg-subtle text-muted-hub cursor-not-allowed opacity-60'
                                                    : 'hover:bg-red-50/60 hover:text-red-700 cursor-pointer border border-transparent hover:border-red-200'
                                            }`}
                                        >
                                            <div className="flex items-center gap-2 truncate">
                                                <div className="colab-avatar w-6 h-6 rounded-lg bg-red-100 text-red-700 font-bold text-xs flex items-center justify-center shrink-0">
                                                    {colab.name.charAt(0).toUpperCase()}
                                                </div>
                                                <span className="text-xs font-bold text-primary-hub truncate">
                                                    {colab.name}
                                                </span>
                                            </div>

                                            <span className="text-[10px] text-muted-hub">
                                                {isAlreadyAssigned ? 'Já escalado' : '+ Atribuir'}
                                            </span>
                                        </button>
                                    );
                                })}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default DayOffSchedule;
