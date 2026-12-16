import React, { useState, useEffect, useMemo, useRef } from 'react';
import { isViewerOnly } from '../services/rbac';
import { 
    CalendarDays, Calendar, Save, Loader2, Users, GripVertical, 
    X, Phone, MessageCircle, LifeBuoy, Search, ChevronLeft, 
    ChevronRight, ChevronDown, ChevronsUpDown, Minimize2, Plus, 
    AlertCircle, CheckCircle2, Sparkles, Filter, Upload, Download, FileSpreadsheet, CalendarRange, CalendarClock
} from 'lucide-react';
import Schedule5x2 from './Schedule5x2';
import { CYCLE_START, SCHEDULE_5X2_CYCLE_DOC, isoToBr, normalizeName } from '../utils/schedule5x2Cycle';
import { SCHEDULE_5X2_COLLECTION } from '../utils/schedule5x2';
import {
    DAILY_SCHEDULE_COLLECTION, DAILY_FIXED_DOC, DAILY_SCHEDULED_DOC, DAY_KEYS, ROLE_KEYS, DAY_LABELS, ROLE_LABELS, formatCountdown,
    slimAssignments, resolveDailySchedule, effectiveAtMs, defaultProgramDate, countAllocations, hasAllocations,
    parseDailyScheduleCsv, buildDailyCsv, diffDailySchedules
} from '../utils/dailyScheduleProgram';
import { SHIFTS, SHIFTS_MAP, normalizeShift } from '../utils/shifts';
import { sundaysOfMonthIso, isDateInCycle, deriveCyclePlantao, mergePlantao } from '../utils/sundayPlantao';
import DailyProgramBar from '../components/schedules/DailyProgramBar';
import ProgramScheduleModal from '../components/schedules/ProgramScheduleModal';
import { formatBR } from '../utils/vacationSchedule';
import { doc, setDoc, writeBatch } from 'firebase/firestore';
import { db } from '../services/firebase';
import { subscribeSharedCollection, subscribeSharedDocument } from '../services/dataCache';
import { useNotification } from '../context/NotificationContext';

// Dias da semana para Escala Diária
const DAYS_OF_WEEK = [
    { id: 'segunda', label: 'Segunda-feira', short: 'Seg' },
    { id: 'terca', label: 'Terça-feira', short: 'Ter' },
    { id: 'quarta', label: 'Quarta-feira', short: 'Qua' },
    { id: 'quinta', label: 'Quinta-feira', short: 'Qui' },
    { id: 'sexta', label: 'Sexta-feira', short: 'Sex' },
    { id: 'sabado', label: 'Sábado', short: 'Sáb' }
];

const ROLES = [
    { 
        key: 'telefonia', 
        label: 'Telefonia', 
        icon: <Phone className="w-3.5 h-3.5" />, 
        bg: 'bg-blue-50/70', 
        border: 'border-blue-200', 
        text: 'text-blue-800',
        badge: 'bg-blue-100 text-blue-700'
    },
    { 
        key: 'huggy', 
        label: 'Huggy / Chat', 
        icon: <MessageCircle className="w-3.5 h-3.5" />, 
        bg: 'bg-purple-50/70', 
        border: 'border-purple-200', 
        text: 'text-purple-800',
        badge: 'bg-purple-100 text-purple-700'
    },
    { 
        key: 'apoio', 
        label: 'Apoio Operacional', 
        icon: <LifeBuoy className="w-3.5 h-3.5" />, 
        bg: 'bg-emerald-50/70', 
        border: 'border-emerald-200', 
        text: 'text-emerald-800',
        badge: 'bg-emerald-100 text-emerald-700'
    }
];

const SHIFT_BADGES = {
    'Abertura': SHIFTS_MAP['Abertura'].badge,
    'Intermediário': SHIFTS_MAP['Intermediário'].badge,
    'Encerramento': SHIFTS_MAP['Encerramento'].badge,
    'Gestão': SHIFTS_MAP['Gestão'].badge,
    'default': 'bg-subtle text-secondary-hub border-subtle'
};

const getSundaysInMonth = (year, month) => {
    const sundays = [];
    const date = new Date(year, month, 1);
    while (date.getDay() !== 0) {
        date.setDate(date.getDate() + 1);
    }
    while (date.getMonth() === month) {
        sundays.push(new Date(date));
        date.setDate(date.getDate() + 7);
    }
    return sundays;
};

const formatDateString = (date) => {
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
};

const MONTH_NAMES = [
    'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
    'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
];

export const OperationalSchedules = ({
    initialTab = 'diaria',
    readOnly = false
}) => {
    const { showToast } = useNotification();
    
    // Switch de Modalidade: 'diaria' | 'plantao'
    const [activeTab, setActiveTab] = useState(() => {
        return (initialTab === 'schedule' || initialTab === 'plantao') ? 'plantao' : 'diaria';
    });

    const [prevInitialTab, setPrevInitialTab] = useState(initialTab);
    if (prevInitialTab !== initialTab) {
        setPrevInitialTab(initialTab);
        setActiveTab((initialTab === 'schedule' || initialTab === 'plantao') ? 'plantao' : 'diaria');
    }

    // Colaboradores ativos
    const [collaborators, setCollaborators] = useState([]);
    const [searchColab, setSearchColab] = useState('');
    const [shiftFilter, setShiftFilter] = useState('all');

    // Escala Diária: vigente ("fixed_schedule") e programada ("scheduled", começa às 00:00 do dia escolhido)
    const [fixedDoc, setFixedDoc] = useState(null);
    const [scheduledDoc, setScheduledDoc] = useState(null);
    const [now, setNow] = useState(() => new Date());
    const [dailySchedule, setDailySchedule] = useState({});          // buffer de edição da escala vigente
    const [originalDailySchedule, setOriginalDailySchedule] = useState({});
    const [syncedResolvedKey, setSyncedResolvedKey] = useState(null);
    const [loadingDaily, setLoadingDaily] = useState(true);
    const [savingDaily, setSavingDaily] = useState(false);
    const [programMode, setProgramMode] = useState(false);           // true: vendo/editando a escala programada
    const [programDraft, setProgramDraft] = useState(null);          // rascunho da escala programada (null = ainda não aberto)
    const [programDate, setProgramDate] = useState('');
    const [programModalOpen, setProgramModalOpen] = useState(false);
    const [savingProgram, setSavingProgram] = useState(false);
    const [importReport, setImportReport] = useState(null);
    const [nameFilter, setNameFilter] = useState('');                  // filtro por nome na Escala Diária
    const csvFileInputRef = useRef(null);

    // Escala 5x2 (schedule_5x2/cycle): de onde vêm os plantonistas automáticos de domingo
    const [cycle, setCycle] = useState(null);

    // Estado da Escala de Plantão (Documento mensal: "YYYY-MM")
    const [currentSundayDate, setCurrentSundayDate] = useState(new Date());
    const [sundaySchedule, setSundaySchedule] = useState({});
    const [originalSundaySchedule, setOriginalSundaySchedule] = useState({});
    const [loadingSunday, setLoadingSunday] = useState(true);
    const [savingSunday, setSavingSunday] = useState(false);

    // Drag & Drop
    const [draggedColab, setDraggedColab] = useState(null);
    const [dragSource, setDragSource] = useState(null); // { type: 'daily'|'plantao', dayId, roleKey, dateString }
    const [dropHighlight, setDropHighlight] = useState(null);
    const [sidebarOpen, setSidebarOpen] = useState(false); // lista de colaboradores recolhida por padrão

    // Controle de recolhimento das abas (Telefonia, Huggy/Chat, Apoio) na Escala Diária
    // Padrão: todas recolhidas destacando a quantidade de pessoas alocadas
    const [collapsedRoles, setCollapsedRoles] = useState(() => {
        const initial = {};
        DAYS_OF_WEEK.forEach(day => {
            ROLES.forEach(role => {
                initial[`${day.id}-${role.key}`] = true;
            });
        });
        return initial;
    });

    const toggleRoleCollapse = (dayId, roleKey) => {
        const key = `${dayId}-${roleKey}`;
        setCollapsedRoles(prev => ({
            ...prev,
            [key]: prev[key] === false ? true : false
        }));
    };

    const handleExpandAllRoles = () => {
        const next = {};
        DAYS_OF_WEEK.forEach(day => {
            ROLES.forEach(role => {
                next[`${day.id}-${role.key}`] = false;
            });
        });
        setCollapsedRoles(next);
    };

    const handleCollapseAllRoles = () => {
        const next = {};
        DAYS_OF_WEEK.forEach(day => {
            ROLES.forEach(role => {
                next[`${day.id}-${role.key}`] = true;
            });
        });
        setCollapsedRoles(next);
    };

    // Cálculos de data para Plantão
    const sundayYear = currentSundayDate.getFullYear();
    const sundayMonth = currentSundayDate.getMonth();
    const sundayDocumentId = `${sundayYear}-${String(sundayMonth + 1).padStart(2, '0')}`;
    const sundays = useMemo(() => getSundaysInMonth(sundayYear, sundayMonth), [sundayYear, sundayMonth]);
    const sundayIsos = useMemo(() => sundaysOfMonthIso(sundayYear, sundayMonth), [sundayYear, sundayMonth]);

    // 1. Carrega Colaboradores Ativos
    useEffect(() => {
        const unsub = subscribeSharedCollection("collaborators", (items) => {
            const active = items
                .filter(c => c.active !== false && String(c.status || '').toLowerCase() !== 'inativo' && !isViewerOnly(c))
                .map(c => ({
                    id: c.id || c.firestoreId || c.uid,
                    name: c.name || c.email?.split('@')[0] || 'Colaborador',
                    shift: normalizeShift(c.shift),
                    role: c.role || 'Operador',
                    photoURL: c.photoURL || c.photoUrl || null
                }))
                .sort((a, b) => a.name.localeCompare(b.name));
            setCollaborators(active);
        });
        return () => unsub();
    }, []);

    // 2. Carrega a Escala Diária vigente e a programada
    useEffect(() => {
        let isMounted = true;
        const unsubFixed = subscribeSharedDocument(DAILY_SCHEDULE_COLLECTION, DAILY_FIXED_DOC, (docData) => {
            if (!isMounted) return;
            setFixedDoc(docData || null);
            setLoadingDaily(false);
        });
        const unsubScheduled = subscribeSharedDocument(DAILY_SCHEDULE_COLLECTION, DAILY_SCHEDULED_DOC, (docData) => {
            if (!isMounted) return;
            setScheduledDoc(docData || null);
        });

        const timer = setTimeout(() => {
            if (isMounted) setLoadingDaily(false);
        }, 1200);

        return () => {
            isMounted = false;
            clearTimeout(timer);
            unsubFixed();
            unsubScheduled();
        };
    }, []);

    // Relógio: a escala programada passa a valer sozinha às 00:00, mesmo com a tela aberta
    useEffect(() => {
        const interval = setInterval(() => setNow(new Date()), 30000);
        return () => clearInterval(interval);
    }, []);

    const pendingStartDate = scheduledDoc?.effectiveDate || null;
    useEffect(() => {
        if (!pendingStartDate) return undefined;
        const delay = effectiveAtMs(pendingStartDate) - Date.now();
        if (delay <= 0 || delay > 2147483000) return undefined;
        const timer = setTimeout(() => setNow(new Date()), delay + 300);
        return () => clearTimeout(timer);
    }, [pendingStartDate]);

    // Escala em vigor agora: a vigente até 00:00 do dia programado e a programada depois
    const resolved = useMemo(
        () => resolveDailySchedule({ fixed: fixedDoc, scheduled: scheduledDoc, now }),
        [fixedDoc, scheduledDoc, now]
    );
    const pending = resolved.pending;
    const pendingSlim = useMemo(() => (pending ? slimAssignments(pending.assignments) : {}), [pending]);
    const resolvedKey = useMemo(() => JSON.stringify(resolved.assignments), [resolved.assignments]);
    if (syncedResolvedKey !== resolvedKey) {
        const slim = slimAssignments(resolved.assignments);
        setSyncedResolvedKey(resolvedKey);
        setDailySchedule(slim);
        setOriginalDailySchedule(slim);
    }

    // 3. Carrega Escala de Plantão
    useEffect(() => {
        let isMounted = true;
        const unsub = subscribeSharedDocument("sunday_schedules", sundayDocumentId, (docData) => {
            if (!isMounted) return;
            if (docData && docData.assignments) {
                setSundaySchedule(docData.assignments);
                setOriginalSundaySchedule(docData.assignments);
            } else {
                setSundaySchedule({});
                setOriginalSundaySchedule({});
            }
            setLoadingSunday(false);
        });

        const timer = setTimeout(() => {
            if (isMounted) setLoadingSunday(false);
        }, 1200);

        return () => {
            isMounted = false;
            clearTimeout(timer);
            unsub();
        };
    }, [sundayDocumentId]);

    // 4. Carrega a Escala 5x2 (plantonistas de domingo automáticos)
    useEffect(() => {
        const unsub = subscribeSharedDocument(SCHEDULE_5X2_COLLECTION, SCHEDULE_5X2_CYCLE_DOC, (docData) => {
            setCycle(docData || null);
        });
        return () => unsub();
    }, []);

    // Plantonistas do mês vindos da Escala 5x2 (quem trabalha no domingo); não são gravados, só calculados
    const cyclePlantao = useMemo(
        () => deriveCyclePlantao({ cycle, sundays: sundayIsos, collaborators }),
        [cycle, sundayIsos, collaborators]
    );

    // Escala Diária mostrada e editada: a programada (modo programação) ou a vigente
    const showingProgram = programMode && (!readOnly || Boolean(pending));
    const activeDaily = useMemo(
        () => (showingProgram ? (readOnly ? pendingSlim : (programDraft || {})) : dailySchedule),
        [showingProgram, readOnly, pendingSlim, programDraft, dailySchedule]
    );
    const setActiveDaily = showingProgram && !readOnly ? setProgramDraft : setDailySchedule;

    // Filtro por nome: cada pessoa que bate com a busca e o posto dela em cada dia
    const nameQuery = normalizeName(nameFilter);
    const personSummaries = useMemo(() => {
        if (!nameQuery) return [];
        const byPerson = new Map();
        DAY_KEYS.forEach((day) => ROLE_KEYS.forEach((role) => (activeDaily[day]?.[role] || []).forEach((c) => {
            if (!normalizeName(c.name).includes(nameQuery)) return;
            if (!byPerson.has(c.id)) byPerson.set(c.id, { id: c.id, name: c.name, shift: normalizeShift(c.shift), days: {} });
            byPerson.get(c.id).days[day] = role;
        })));
        return [...byPerson.values()].sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
    }, [nameQuery, activeDaily]);

    // Filtro de Colaboradores na Barra Lateral
    const filteredColabs = useMemo(() => {
        return collaborators.filter(c => {
            const matchesName = c.name.toLowerCase().includes(searchColab.toLowerCase());
            const matchesShift = shiftFilter === 'all' || c.shift === shiftFilter;
            return matchesName && matchesShift;
        });
    }, [collaborators, searchColab, shiftFilter]);

    // Verificação de Alterações Pendentes (isDirty)
    const isDailyDirty = useMemo(() => {
        return JSON.stringify(dailySchedule) !== JSON.stringify(originalDailySchedule);
    }, [dailySchedule, originalDailySchedule]);

    const isSundayDirty = useMemo(() => {
        return JSON.stringify(sundaySchedule) !== JSON.stringify(originalSundaySchedule);
    }, [sundaySchedule, originalSundaySchedule]);

    // --- SALVAR ESCALA DIÁRIA (VIGENTE) ---
    const handleSaveDaily = async () => {
        if (readOnly) return;
        setSavingDaily(true);
        try {
            const slim = slimAssignments(dailySchedule);
            const batch = writeBatch(db);
            // Sem merge: substitui o documento inteiro (o merge manteria o conteúdo pesado antigo)
            batch.set(doc(db, DAILY_SCHEDULE_COLLECTION, DAILY_FIXED_DOC), {
                type: "fixed",
                assignments: slim,
                updatedAt: new Date()
            });
            // Se a escala programada já entrou em vigor, esta gravação a consolida na vigente
            if (scheduledDoc && resolved.promoted) batch.delete(doc(db, DAILY_SCHEDULE_COLLECTION, DAILY_SCHEDULED_DOC));
            await batch.commit();
            setDailySchedule(slim);
            setOriginalDailySchedule(slim);
            showToast("Escala diária salva com sucesso!", "success");
        } catch (err) {
            console.error("Erro ao salvar escala diária:", err);
            showToast("Erro ao salvar escala diária.", "error");
        } finally {
            setSavingDaily(false);
        }
    };

    // --- ESCALA PROGRAMADA ---
    const minProgramDate = defaultProgramDate(now);

    const openProgramMode = () => {
        if (programDraft === null || (readOnly && pending)) {
            // Começa da escala já programada; sem programação, de uma cópia da vigente
            setProgramDraft(pending ? pendingSlim : JSON.parse(JSON.stringify(originalDailySchedule)));
        }
        setImportReport(null);
        setProgramMode(true);
    };

    // Do aviso da aba Plantão: abre a Escala Diária já na escala programada
    const viewProgramFromPlantao = () => {
        setActiveTab('diaria');
        openProgramMode();
    };

    const closeProgramMode = () => {
        setImportReport(null);
        setProgramMode(false);
    };

    const openProgramModal = () => {
        setProgramDate(pending?.effectiveDate || minProgramDate);
        setProgramModalOpen(true);
    };

    const handleConfirmProgram = async () => {
        if (readOnly || !programDraft) return;
        setSavingProgram(true);
        try {
            const batch = writeBatch(db);
            // Se a programada anterior já virou a vigente, guarda-a em fixed_schedule antes de sobrescrever
            if (resolved.promoted) {
                batch.set(doc(db, DAILY_SCHEDULE_COLLECTION, DAILY_FIXED_DOC), {
                    type: "fixed",
                    assignments: slimAssignments(resolved.assignments),
                    updatedAt: new Date()
                });
            }
            batch.set(doc(db, DAILY_SCHEDULE_COLLECTION, DAILY_SCHEDULED_DOC), {
                type: "scheduled",
                assignments: slimAssignments(programDraft),
                effectiveDate: programDate,
                effectiveAt: new Date(effectiveAtMs(programDate)),
                updatedAt: new Date()
            });
            await batch.commit();
            setProgramModalOpen(false);
            setProgramDraft(null);
            setProgramMode(false);
            setImportReport(null);
            showToast(`Escala programada para ${isoToBr(programDate)} às 00:00.`, "success");
        } catch (err) {
            console.error("Erro ao programar escala diária:", err);
            showToast("Erro ao programar a escala diária.", "error");
        } finally {
            setSavingProgram(false);
        }
    };

    const handleCancelProgram = async () => {
        if (readOnly || !pending) return;
        if (!window.confirm(`Cancelar a escala programada para ${isoToBr(pending.effectiveDate)}? A escala vigente continua valendo.`)) return;
        try {
            const batch = writeBatch(db);
            batch.delete(doc(db, DAILY_SCHEDULE_COLLECTION, DAILY_SCHEDULED_DOC));
            await batch.commit();
            setProgramDraft(null);
            setProgramMode(false);
            showToast("Programação cancelada. A escala vigente foi mantida.", "success");
        } catch (err) {
            console.error("Erro ao cancelar programação:", err);
            showToast("Erro ao cancelar a programação.", "error");
        }
    };

    const programDiff = useMemo(
        () => diffDailySchedules(slimAssignments(resolved.assignments), slimAssignments(programDraft || {})),
        [resolved.assignments, programDraft]
    );

    // --- IMPORTAR ESCALA DIARIA VIA CSV (Dia;Canal;Colaborador;Turno) ---
    const handleImportCsv = (e) => {
        if (readOnly) return;
        const input = e.target;
        const file = input.files?.[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (event) => {
            try {
                const csvText = event.target?.result;
                if (!csvText || typeof csvText !== 'string') {
                    showToast("Arquivo CSV inválido ou vazio.", "error");
                    return;
                }

                const result = parseDailyScheduleCsv(csvText, collaborators);
                const report = { fileName: file.name, total: result.total, unmatched: result.unmatched, fuzzy: result.fuzzy, duplicates: result.duplicates };
                if (result.total === 0) {
                    if (result.unmatched.length > 0) setImportReport(report);
                    showToast(result.errors[0] || "Nenhum nome do arquivo corresponde a um colaborador ativo.", "warning");
                    return;
                }

                // Substitui a escala em edição (programada ou vigente) pela importada
                setActiveDaily(result.schedule);
                setImportReport(report);
                showToast(
                    showingProgram
                        ? `Escala importada (${result.total} alocações). Clique em "Programar escala" para definir o início.`
                        : `Escala importada (${result.total} alocações)! Clique em "Salvar Escala Diária" para confirmar.`,
                    "success"
                );
            } catch (err) {
                console.error("Erro ao importar CSV:", err);
                showToast("Falha ao processar o arquivo CSV: " + err.message, "error");
            } finally {
                input.value = "";
            }
        };
        reader.readAsText(file, "UTF-8");
    };

    // --- EXPORTAR A ESCALA DIÁRIA EM TELA EM CSV ---
    const handleExportCsv = () => {
        try {
            const blob = new Blob([buildDailyCsv(activeDaily)], { type: "text/csv;charset=utf-8;" });
            const url = URL.createObjectURL(blob);
            const link = document.createElement("a");
            link.href = url;
            link.setAttribute("download", `escala_diaria_hubdesk${showingProgram ? '_programada' : ''}_${new Date().toISOString().split("T")[0]}.csv`);
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            URL.revokeObjectURL(url);
            showToast("Escala diária exportada em CSV com sucesso!", "success");
        } catch (err) {
            console.error("Erro ao exportar CSV:", err);
            showToast("Erro ao exportar CSV.", "error");
        }
    };

    const handleSaveSunday = async () => {
        if (readOnly) return;
        setSavingSunday(true);
        try {
            const slim = slimAssignments(sundaySchedule);
            await setDoc(doc(db, "sunday_schedules", sundayDocumentId), {
                month: sundayDocumentId,
                assignments: slim,
                updatedAt: new Date()
            });
            setSundaySchedule(slim);
            setOriginalSundaySchedule(slim);
            showToast("Escala de plantão salva com sucesso!", "success");
        } catch (err) {
            console.error("Erro ao salvar plantão:", err);
            showToast("Erro ao salvar escala de plantão.", "error");
        } finally {
            setSavingSunday(false);
        }
    };

    // --- DRAG & DROP HANDLERS ---
    const handleDragStart = (e, colab, sourceInfo) => {
        if (readOnly) return;
        setDraggedColab(colab);
        setDragSource(sourceInfo);
        e.dataTransfer.effectAllowed = "move";
        setTimeout(() => {
            if (e.target) e.target.style.opacity = '0.4';
        }, 0);
    };

    const handleDragEnd = (e) => {
        if (readOnly) return;
        if (e.target) e.target.style.opacity = '1';
        setDraggedColab(null);
        setDragSource(null);
        setDropHighlight(null);
    };

    const handleDragOver = (e, highlightKey) => {
        if (readOnly) return;
        e.preventDefault();
        e.dataTransfer.dropEffect = "move";
        if (dropHighlight !== highlightKey) {
            setDropHighlight(highlightKey);
        }
    };

    // Drop na Escala Diária
    const handleDropDaily = (e, targetDay, targetRole) => {
        if (readOnly) return;
        e.preventDefault();
        setDropHighlight(null);
        if (!draggedColab) return;

        setActiveDaily(prev => {
            const next = JSON.parse(JSON.stringify(prev));

            // Se arrastado de outra função ou outro dia, remove da origem
            if (dragSource && dragSource.type === 'daily' && dragSource.dayId && dragSource.roleKey) {
                if (next[dragSource.dayId] && next[dragSource.dayId][dragSource.roleKey]) {
                    next[dragSource.dayId][dragSource.roleKey] = next[dragSource.dayId][dragSource.roleKey].filter(c => c.id !== draggedColab.id);
                }
            }

            // Soltou na barra lateral para remover
            if (!targetDay || !targetRole) return next;

            // Inicializa estrutura
            if (!next[targetDay]) next[targetDay] = { telefonia: [], huggy: [], apoio: [] };
            if (!next[targetDay][targetRole]) next[targetDay][targetRole] = [];

            // Remove duplicata no mesmo dia se já estiver em outra função
            next[targetDay].telefonia = (next[targetDay].telefonia || []).filter(c => c.id !== draggedColab.id);
            next[targetDay].huggy = (next[targetDay].huggy || []).filter(c => c.id !== draggedColab.id);
            next[targetDay].apoio = (next[targetDay].apoio || []).filter(c => c.id !== draggedColab.id);

            // Adiciona na função de destino
            next[targetDay][targetRole].push(draggedColab);
            return next;
        });
    };

    // Drop na Escala de Plantão
    const handleDropSunday = (e, targetDate) => {
        if (readOnly) return;
        e.preventDefault();
        setDropHighlight(null);
        if (!draggedColab) return;
        if (targetDate && (cyclePlantao[targetDate] || []).some(c => c.id === draggedColab.id)) {
            showToast(`${draggedColab.name} já está neste plantão pela Escala 5x2.`, "warning");
            return;
        }

        setSundaySchedule(prev => {
            const next = { ...prev };

            // Se arrastado de outro domingo, remove da origem
            if (dragSource && dragSource.type === 'plantao' && dragSource.dateString) {
                if (next[dragSource.dateString]) {
                    next[dragSource.dateString] = next[dragSource.dateString].filter(c => c.id !== draggedColab.id);
                }
            }

            // Soltou na barra lateral para remover
            if (!targetDate) return next;

            if (!next[targetDate]) next[targetDate] = [];
            if (!next[targetDate].some(c => c.id === draggedColab.id)) {
                next[targetDate] = [...next[targetDate], draggedColab];
            }

            return next;
        });
    };

    // Remoção rápida de colaborador
    const handleRemoveDaily = (dayId, roleKey, colabId) => {
        if (readOnly) return;
        setActiveDaily(prev => {
            const next = JSON.parse(JSON.stringify(prev));
            if (next[dayId] && next[dayId][roleKey]) {
                next[dayId][roleKey] = next[dayId][roleKey].filter(c => c.id !== colabId);
            }
            return next;
        });
    };

    const handleRemoveSunday = (dateString, colabId) => {
        if (readOnly) return;
        setSundaySchedule(prev => {
            const next = { ...prev };
            if (next[dateString]) {
                next[dateString] = next[dateString].filter(c => c.id !== colabId);
            }
            return next;
        });
    };

    return (
        <div className="flex-1 flex flex-col h-full bg-subtle overflow-hidden">
            {/* CABEÇALHO UNIFICADO COM SWITCH DE MODALIDADE */}
            <div className="bg-surface border-b border-subtle px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-3 shrink-0 shadow-2xs z-20">
                <div className="flex items-center gap-3">
                    <div>
                        <div className="flex items-center gap-2 mb-1 text-xs font-semibold text-rose-500 uppercase tracking-wider">
    <CalendarDays className="w-3.5 h-3.5" />
    <span>Escalas &amp; Plantões</span>
</div>
<div className="flex items-center gap-2">
                            <h1 className="font-brand text-2xl sm:text-3xl font-bold text-primary-hub tracking-tight">
                                {activeTab === 'diaria' ? 'Escala Diária Operacional' : activeTab === '5x2' ? 'Escala 5x2' : 'Escala de Plantão (Domingos)'}
                            </h1>
                            <span className="text-xs px-2 py-0.5 rounded-full font-bold bg-subtle text-secondary-hub border border-subtle">
                                {activeTab === 'diaria' ? (showingProgram ? 'Escala programada' : 'Horários Fixos Semanais') : activeTab === '5x2' ? `A partir de ${formatBR(CYCLE_START)}` : `${MONTH_NAMES[sundayMonth]} ${sundayYear}`}
                            </span>
                        </div>
                        <p className="text-xs text-secondary-hub hidden sm:block">
                            {activeTab === 'diaria'
                                ? 'Distribuição semanal dos postos de atendimento: Telefonia, Huggy e Apoio'
                                : activeTab === '5x2'
                                    ? 'Rodízio de 3 semanas: 5 dias de trabalho e 2 de folga por semana'
                                    : 'Quem trabalha no domingo na Escala 5x2 entra sozinho no plantão; lance manualmente só os extras'}
                        </p>
                    </div>
                </div>

                <div className="flex items-center gap-2.5 flex-wrap">
                    {/* Mostrar/ocultar lista de colaboradores (usada para montar a escala) */}
                    {!readOnly && activeTab !== '5x2' && (
                        <button
                            type="button"
                            onClick={() => setSidebarOpen(v => !v)}
                            aria-pressed={sidebarOpen}
                            className={`px-3 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                                sidebarOpen
                                    ? 'bg-red-600 text-white border-red-500'
                                    : 'bg-subtle text-secondary-hub border-subtle hover:text-primary-hub'
                            }`}
                            title={sidebarOpen ? 'Recolher lista de colaboradores' : 'Mostrar colaboradores para montar a escala'}
                        >
                            <Users className="w-3.5 h-3.5" />
                            <span>Colaboradores</span>
                        </button>
                    )}

                    {/* Switch de Abas: Escala Diária vs Escala de Plantão */}
                    <div className="flex items-center bg-subtle p-0.5 rounded-xl border border-subtle text-xs font-bold">
                        <button
                            type="button"
                            onClick={() => setActiveTab('diaria')}
                            className={`px-3.5 py-1.5 rounded-lg flex items-center gap-2 transition-all cursor-pointer ${
                                activeTab === 'diaria'
                                    ? 'bg-surface text-primary-hub shadow-xs font-black'
                                    : 'text-secondary-hub hover:text-primary-hub'
                            }`}
                        >
                            <CalendarDays className="w-3.5 h-3.5 text-blue-600" />
                            <span>Escala Diária</span>
                        </button>
                        <button
                            type="button"
                            onClick={() => setActiveTab('plantao')}
                            className={`px-3.5 py-1.5 rounded-lg flex items-center gap-2 transition-all cursor-pointer ${
                                activeTab === 'plantao'
                                    ? 'bg-surface text-primary-hub shadow-xs font-black'
                                    : 'text-secondary-hub hover:text-primary-hub'
                            }`}
                        >
                            <Calendar className="w-3.5 h-3.5 text-amber-600" />
                            <span>Escala de Plantão</span>
                        </button>
                        <button
                            type="button"
                            onClick={() => setActiveTab('5x2')}
                            className={`px-3.5 py-1.5 rounded-lg flex items-center gap-2 transition-all cursor-pointer ${
                                activeTab === '5x2'
                                    ? 'bg-surface text-primary-hub shadow-xs font-black'
                                    : 'text-secondary-hub hover:text-primary-hub'
                            }`}
                        >
                            <CalendarRange className="w-3.5 h-3.5 text-emerald-600" />
                            <span>Escala 5x2</span>
                        </button>
                    </div>

                    {/* Controles Específicos para Escala de Plantão (Mês anterior / próximo) */}
                    {activeTab === 'plantao' && (
                        <div className="flex items-center gap-1.5">
                            <div className="flex items-center bg-subtle p-0.5 rounded-xl border border-subtle">
                                <button
                                    type="button"
                                    onClick={() => setCurrentSundayDate(new Date(sundayYear, sundayMonth - 1, 1))}
                                    className="p-1.5 hover:bg-surface rounded-lg text-secondary-hub hover:text-primary-hub transition-colors cursor-pointer"
                                    title="Mês Anterior"
                                    aria-label="Mês Anterior"
                                >
                                    <ChevronLeft className="w-4 h-4" />
                                </button>
                                <div className="relative flex items-center">
                                    <select
                                        value={`${sundayYear}-${sundayMonth}`}
                                        onChange={(e) => {
                                            const [y, m] = e.target.value.split('-').map(Number);
                                            setCurrentSundayDate(new Date(y, m, 1));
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
                                    onClick={() => setCurrentSundayDate(new Date(sundayYear, sundayMonth + 1, 1))}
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
                                onClick={() => setCurrentSundayDate(new Date())}
                                className="px-2.5 py-1.5 text-xs font-bold text-secondary-hub hover:text-primary-hub bg-subtle hover:bg-surface rounded-xl border border-subtle transition-all cursor-pointer shadow-2xs hover:shadow-xs"
                                title="Ir para o mês atual"
                                aria-label="Ir para o mês atual"
                            >
                                Hoje
                            </button>
                        </div>
                    )}

                    {/* Botões de Ação da Escala Diária (Importar CSV, Exportar e Salvar) */}
                    {!readOnly && activeTab !== '5x2' && (
                        activeTab === 'diaria' ? (
                            <div className="flex items-center gap-2">
                                <input
                                    type="file"
                                    ref={csvFileInputRef}
                                    onChange={handleImportCsv}
                                    accept=".csv"
                                    className="hidden"
                                />
                                <button
                                    type="button"
                                    onClick={() => csvFileInputRef.current?.click()}
                                    className="px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-2 bg-surface hover:bg-subtle text-secondary-hub border border-subtle hover:border-strong shadow-2xs transition-all cursor-pointer active:scale-95"
                                    title={showingProgram ? 'Importar a escala programada a partir de um arquivo .csv (substitui o rascunho)' : 'Importar um arquivo .csv na escala VIGENTE (substitui a escala atual). Para uma escala futura, use Programar nova escala'}
                                >
                                    <Upload className="w-3.5 h-3.5 text-blue-600" />
                                    <span>Importar Escala (.csv)</span>
                                </button>
                                <button
                                    type="button"
                                    onClick={handleExportCsv}
                                    className="px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 bg-surface hover:bg-subtle text-secondary-hub border border-subtle hover:border-strong shadow-2xs transition-all cursor-pointer active:scale-95"
                                    title="Exportar a escala diária atual em formato CSV"
                                >
                                    <Download className="w-3.5 h-3.5 text-secondary-hub" />
                                    <span>Exportar</span>
                                </button>
                                {showingProgram ? (
                                    <button
                                        type="button"
                                        onClick={openProgramModal}
                                        disabled={!hasAllocations(programDraft)}
                                        className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 shadow-xs transition-all ${
                                            hasAllocations(programDraft)
                                                ? 'bg-blue-600 hover:bg-blue-700 text-white cursor-pointer'
                                                : 'bg-subtle text-muted-hub cursor-not-allowed border border-subtle'
                                        }`}
                                        title="Escolher o dia de início (00:00) e confirmar a programação"
                                    >
                                        <CalendarClock className="w-3.5 h-3.5" />
                                        <span>{pending ? 'Atualizar programação' : 'Programar escala'}</span>
                                    </button>
                                ) : (
                                    <button
                                    type="button"
                                    onClick={handleSaveDaily}
                                    disabled={savingDaily || !isDailyDirty}
                                    className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 shadow-xs transition-all cursor-pointer ${
                                        isDailyDirty
                                            ? 'bg-red-600 hover:bg-red-700 text-white animate-pulse'
                                            : 'bg-subtle text-muted-hub cursor-not-allowed border border-subtle'
                                    }`}
                                >
                                    {savingDaily ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                                    <span>{savingDaily ? 'Salvando...' : isDailyDirty ? 'Salvar Escala Diária' : 'Salvo'}</span>
                                </button>
                                )}
                            </div>
                        ) : (
                            <button
                                type="button"
                                onClick={handleSaveSunday}
                                disabled={savingSunday || !isSundayDirty}
                                className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 shadow-xs transition-all cursor-pointer ${
                                    isSundayDirty
                                        ? 'bg-red-600 hover:bg-red-700 text-white animate-pulse'
                                        : 'bg-subtle text-muted-hub cursor-not-allowed border border-subtle'
                                }`}
                            >
                                {savingSunday ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                                <span>{savingSunday ? 'Salvando...' : isSundayDirty ? 'Salvar Plantão' : 'Salvo'}</span>
                            </button>
                        )
                    )}
                </div>
            </div>

            {/* ESCALA 5x2 (a partir de 16/12/2026) */}
            {activeTab === '5x2' && <Schedule5x2 readOnly={readOnly} />}

            {/* CORPO PRINCIPAL COM SIDEBAR ARRASTÁVEL E QUADRO DE ESCALA */}
            <div className={`flex-1 flex overflow-hidden ${activeTab === '5x2' ? 'hidden' : ''}`}>
                {/* 1. BARRA LATERAL DE EQUIPE ATIVA (DRAGGABLE) */}
                {!readOnly && sidebarOpen && (
                    <aside
                        onDragOver={(e) => handleDragOver(e, 'trash')}
                        onDrop={(e) => {
                            if (activeTab === 'diaria') handleDropDaily(e, null, null);
                            else handleDropSunday(e, null);
                        }}
                        className="w-64 sm:w-72 bg-surface border-r border-subtle flex flex-col shrink-0 overflow-hidden shadow-xs z-10"
                    >
                        <div className="p-3.5 border-b border-subtle space-y-2.5 bg-gray-50/50">
                            <div className="flex items-center justify-between">
                                <span className="text-xs font-black uppercase tracking-wider text-secondary-hub flex items-center gap-1.5">
                                    <Users className="w-3.5 h-3.5 text-red-600" />
                                    Equipe Disponível ({collaborators.length})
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
                                value={shiftFilter}
                                onChange={(e) => setShiftFilter(e.target.value)}
                                className="w-full py-1 px-2 text-xs bg-surface border border-subtle rounded-lg text-secondary-hub font-semibold focus:outline-none focus:ring-1 focus:ring-red-500 cursor-pointer"
                            >
                                <option value="all">Todos os Turnos</option>
                                {SHIFTS.map((sh) => (
                                    <option key={sh.id} value={sh.id}>{sh.label} ({sh.hours})</option>
                                ))}
                            </select>
                        </div>

                        {/* Lista de Colaboradores Arrastáveis */}
                        <div className="flex-1 overflow-y-auto p-2 space-y-1.5 scrollbar-thin">
                            {filteredColabs.length === 0 ? (
                                <div className="p-6 text-center text-xs text-muted-hub">
                                    Nenhum colaborador encontrado
                                </div>
                            ) : (
                                filteredColabs.map(colab => (
                                    <div
                                        key={colab.id}
                                        draggable={!readOnly}
                                        onDragStart={(e) => handleDragStart(e, colab, { type: activeTab, colabId: colab.id })}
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
                                                <span className={`shift-tag inline-block text-[10px] font-semibold px-1.5 py-0.2 rounded border ${SHIFT_BADGES[normalizeShift(colab.shift)] || SHIFT_BADGES.default}`}>
                                                    {normalizeShift(colab.shift)}
                                                </span>
                                            </div>
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>

                        <div className="p-2 border-t border-subtle bg-subtle text-[11px] text-muted-hub text-center select-none">
                            💡 Arraste para o quadro ao lado ou solte aqui para remover
                        </div>
                    </aside>
                )}

                {/* 2. ÁREA DE QUADROS (KANBAN DA ESCALA ATIVA) */}
                <main className="flex-1 overflow-x-auto p-4 sm:p-6 bg-subtle flex flex-col">
                    {activeTab === 'diaria' ? (
                        /* ======================================================== */
                        /* MODALIDADE 1: ESCALA DIÁRIA (FIXA DE SEGUNDA A SÁBADO)   */
                        /* ======================================================== */
                        loadingDaily ? (
                            <div className="flex-1 flex flex-col items-center justify-center p-12">
                                <Loader2 className="w-8 h-8 text-blue-600 animate-spin mb-3" />
                                <span className="text-xs font-bold text-secondary-hub">Carregando escala diária...</span>
                            </div>
                        ) : (
                            <div className="flex flex-col">
                                <DailyProgramBar
                                    now={now}
                                    pending={pending}
                                    promotedSince={resolved.promoted ? scheduledDoc?.effectiveDate : null}
                                    programMode={showingProgram}
                                    readOnly={readOnly}
                                    importReport={importReport}
                                    onOpenProgram={openProgramMode}
                                    onBackToCurrent={closeProgramMode}
                                    onCancelProgram={handleCancelProgram}
                                    onDismissReport={() => setImportReport(null)}
                                />

                                {/* FILTRO POR NOME: cada colaborador confere o próprio posto em cada dia */}
                                <div className="mb-4 bg-surface p-3 rounded-2xl border border-subtle shadow-2xs space-y-3">
                                    <div className="relative">
                                        <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-hub" />
                                        <input
                                            type="text"
                                            value={nameFilter}
                                            onChange={(e) => setNameFilter(e.target.value)}
                                            placeholder="Digite seu nome para ver como ficou a sua escala..."
                                            aria-label="Filtrar a escala por nome do colaborador"
                                            className="w-full pl-9 pr-9 py-2 text-sm bg-subtle/60 border border-subtle rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-primary-hub"
                                        />
                                        {nameFilter && (
                                            <button type="button" onClick={() => setNameFilter('')} className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-md text-muted-hub hover:text-primary-hub cursor-pointer" aria-label="Limpar filtro" title="Limpar filtro">
                                                <X className="w-3.5 h-3.5" />
                                            </button>
                                        )}
                                    </div>
                                    {nameQuery && (
                                        personSummaries.length === 0 ? (
                                            <p className="text-xs text-secondary-hub px-1">Nenhum colaborador com esse nome nesta escala.</p>
                                        ) : (
                                            <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
                                                {personSummaries.slice(0, 6).map((p) => (
                                                    <div key={p.id} className="rounded-xl border border-subtle bg-subtle/40 p-2.5">
                                                        <div className="flex items-center justify-between gap-2 mb-1.5">
                                                            <span className="text-xs font-black text-primary-hub truncate">{p.name}</span>
                                                            <span className={`text-[10px] font-semibold px-1.5 rounded border shrink-0 ${SHIFT_BADGES[p.shift] || SHIFT_BADGES.default}`}>{p.shift}</span>
                                                        </div>
                                                        <div className="grid grid-cols-3 gap-1">
                                                            {DAY_KEYS.map((day) => {
                                                                const role = ROLES.find((r) => r.key === p.days[day]);
                                                                return (
                                                                    <div key={day} className={`rounded-lg px-1.5 py-1 text-center border ${role ? `${role.bg} ${role.border}` : 'bg-surface border-subtle'}`}>
                                                                        <div className="text-[9px] font-bold uppercase text-muted-hub">{DAY_LABELS[day].slice(0, 3)}</div>
                                                                        <div className={`text-[11px] font-black ${role ? role.text : 'text-muted-hub'}`}>{role ? ROLE_LABELS[role.key] : '—'}</div>
                                                                    </div>
                                                                );
                                                            })}
                                                        </div>
                                                    </div>
                                                ))}
                                                {personSummaries.length > 6 && <p className="text-[11px] text-muted-hub self-center">+ {personSummaries.length - 6} pessoas: refine o nome.</p>}
                                            </div>
                                        )
                                    )}
                                </div>

                                {/* BARRA DE ATALHOS: EXPANDIR TUDO / RECOLHER TUDO */}
                                <div className="flex items-center justify-between flex-wrap gap-2.5 mb-4 bg-surface p-3 rounded-2xl border border-subtle shadow-2xs">
                                    <div className="flex items-center gap-2">
                                        <span className="text-xs font-bold text-secondary-hub">Postos de Trabalho:</span>
                                        <div className="flex items-center gap-1.5 flex-wrap">
                                            {ROLES.map(r => (
                                                <span key={r.key} className={`text-[11px] font-bold px-2.5 py-0.5 rounded-lg flex items-center gap-1.5 ${r.badge} border border-current/10`}>
                                                    {r.icon} {r.label}
                                                </span>
                                            ))}
                                        </div>
                                    </div>

                                    <div className="flex items-center gap-2">
                                        <button
                                            type="button"
                                            onClick={handleExpandAllRoles}
                                            className="px-3 py-1.5 rounded-xl text-xs font-bold bg-subtle hover:bg-subtle text-secondary-hub border border-subtle hover:border-strong flex items-center gap-1.5 transition-all cursor-pointer shadow-2xs active:scale-95"
                                            title="Expandir todas as abas de Telefonia, Huggy e Apoio"
                                        >
                                            <ChevronsUpDown className="w-3.5 h-3.5 text-blue-600" />
                                            <span>Expandir Tudo</span>
                                        </button>
                                        <button
                                            type="button"
                                            onClick={handleCollapseAllRoles}
                                            className="px-3 py-1.5 rounded-xl text-xs font-bold bg-subtle hover:bg-subtle text-secondary-hub border border-subtle hover:border-strong flex items-center gap-1.5 transition-all cursor-pointer shadow-2xs active:scale-95"
                                            title="Recolher todas as abas"
                                        >
                                            <Minimize2 className="w-3.5 h-3.5 text-secondary-hub" />
                                            <span>Recolher Tudo</span>
                                        </button>
                                    </div>
                                </div>

                                <div className="flex gap-4 pb-4 items-start min-w-max">
                                    {DAYS_OF_WEEK.map((day) => {
                                        const dayData = activeDaily[day.id] || { telefonia: [], huggy: [], apoio: [] };
                                        const matchesName = (c) => !nameQuery || normalizeName(c.name).includes(nameQuery);
                                        const totalOperatorsInDay = ROLE_KEYS.reduce((sum, rk) => sum + (dayData[rk] || []).filter(matchesName).length, 0);

                                        return (
                                            <div
                                                key={day.id}
                                                className={`w-72 sm:w-80 bg-surface rounded-2xl border shadow-sm flex flex-col shrink-0 overflow-hidden ${showingProgram ? 'border-blue-300' : 'border-subtle'}`}
                                            >
                                                {/* Cabeçalho do Dia */}
                                                <div className="p-3.5 bg-subtle border-b border-subtle flex items-center justify-between">
                                                    <div>
                                                        <h3 className="font-black text-sm text-primary-hub tracking-tight">
                                                            {day.label}
                                                        </h3>
                                                        <span className="text-[11px] text-muted-hub font-medium">
                                                            Postos operacionais fixos
                                                        </span>
                                                    </div>
                                                    <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-blue-100 text-blue-800 border border-blue-200">
                                                        {nameQuery && totalOperatorsInDay === 0 ? 'sem posto' : `${totalOperatorsInDay} ${totalOperatorsInDay === 1 ? 'operador' : 'operadores'}`}
                                                    </span>
                                                </div>

                                                {/* Postos de Atendimento (Telefonia, Huggy, Apoio) */}
                                                <div className="p-3 space-y-3">
                                                    {ROLES.map(role => {
                                                        const assigned = (dayData[role.key] || []).filter(matchesName);
                                                        if (nameQuery && assigned.length === 0) return null;
                                                        const targetKey = `${day.id}-${role.key}`;
                                                        const isHighlighted = dropHighlight === targetKey;
                                                        const isCollapsed = !nameQuery && collapsedRoles[targetKey] !== false;

                                                        return (
                                                            <div
                                                                key={role.key}
                                                                onDragOver={(e) => handleDragOver(e, targetKey)}
                                                                onDrop={(e) => handleDropDaily(e, day.id, role.key)}
                                                                className={`rounded-2xl border transition-all ${role.bg} ${role.border} ${
                                                                    isHighlighted ? 'ring-2 ring-blue-500 scale-[0.99] bg-surface' : ''
                                                                } p-2.5 flex flex-col shadow-2xs`}
                                                            >
                                                                {/* Cabeçalho do Posto com Ação de Recolher/Expandir */}
                                                                <div
                                                                    onClick={() => toggleRoleCollapse(day.id, role.key)}
                                                                    className={`flex items-center justify-between cursor-pointer select-none group/role ${role.text}`}
                                                                    title={isCollapsed ? `Clique para expandir ${role.label}` : `Clique para recolher ${role.label}`}
                                                                >
                                                                    <div className="flex items-center gap-1.5 min-w-0">
                                                                        <div className="p-1 rounded-lg bg-white/70 shadow-2xs group-hover/role:bg-surface transition-colors">
                                                                            {role.icon}
                                                                        </div>
                                                                        <span className="text-xs font-black uppercase tracking-wider truncate">
                                                                            {role.label}
                                                                        </span>
                                                                    </div>

                                                                    <div className="flex items-center gap-1.5 shrink-0">
                                                                        {/* Destaque da quantidade de pessoas naquela tarefa */}
                                                                        <span className={`text-xs font-black px-2.5 py-0.5 rounded-full transition-all flex items-center gap-1 shadow-2xs ${
                                                                            assigned.length > 0 
                                                                                ? `${role.badge} border border-current/20 scale-105` 
                                                                                : 'bg-white/80 text-muted-hub border border-subtle'
                                                                        }`}>
                                                                            <span>{assigned.length}</span>
                                                                            <span className="text-[10px] font-bold opacity-80">
                                                                                {assigned.length === 1 ? 'operador' : 'operadores'}
                                                                            </span>
                                                                        </span>

                                                                        <div className="p-1 rounded-md text-gray-400 group-hover/role:text-gray-700 hover:bg-black/5 transition-colors">
                                                                            {isCollapsed ? (
                                                                                <ChevronRight className="w-3.5 h-3.5" />
                                                                            ) : (
                                                                                <ChevronDown className="w-3.5 h-3.5" />
                                                                            )}
                                                                        </div>
                                                                    </div>
                                                                </div>

                                                                {/* Quando Recolhido: exibe resumo elegante e compacto */}
                                                                {isCollapsed ? (
                                                                    <div 
                                                                        onClick={() => toggleRoleCollapse(day.id, role.key)}
                                                                        className="mt-2 cursor-pointer"
                                                                    >
                                                                        {assigned.length > 0 ? (
                                                                            <div className="bg-white/85 rounded-xl p-2 border border-gray-200/70 hover:bg-surface hover:border-strong transition-all">
                                                                                <div className="flex items-center justify-between gap-1 text-[11px] text-secondary-hub">
                                                                                    <div className="flex items-center gap-1.5 truncate">
                                                                                        {/* Mini avatares */}
                                                                                        <div className="flex -space-x-1.5 shrink-0 overflow-hidden">
                                                                                            {assigned.slice(0, 4).map(c => (
                                                                                                <div 
                                                                                                    key={c.id} 
                                                                                                    className="w-5 h-5 rounded-full bg-gray-200 border border-white text-[9px] font-bold text-secondary-hub flex items-center justify-center shrink-0"
                                                                                                    title={c.name}
                                                                                                >
                                                                                                    {c.name.charAt(0).toUpperCase()}
                                                                                                </div>
                                                                                            ))}
                                                                                            {assigned.length > 4 && (
                                                                                                <div className="w-5 h-5 rounded-full bg-subtle border border-white text-[8px] font-bold text-secondary-hub flex items-center justify-center shrink-0">
                                                                                                    +{assigned.length - 4}
                                                                                                </div>
                                                                                            )}
                                                                                        </div>
                                                                                        <span className="truncate font-semibold text-primary-hub text-[11px]">
                                                                                            {assigned.map(c => c.name.split(' ')[0]).join(', ')}
                                                                                        </span>
                                                                                    </div>
                                                                                    <span className="text-[10px] text-muted-hub font-medium shrink-0 ml-1">
                                                                                        Expandir ▾
                                                                                    </span>
                                                                                </div>
                                                                            </div>
                                                                        ) : (
                                                                            <div className="h-7 flex items-center justify-center border border-dashed border-gray-300/80 rounded-xl text-muted-hub text-[10px] font-medium bg-white/30 select-none">
                                                                                {readOnly ? 'Sem operadores' : 'Nenhum operador (solte aqui)'}
                                                                            </div>
                                                                        )}
                                                                    </div>
                                                                ) : (
                                                                    /* Quando Expandido: Lista detalhada completa com drag e remoção */
                                                                    <div className="mt-2.5 space-y-1.5 min-h-[46px]">
                                                                        {assigned.length === 0 ? (
                                                                            <div className="h-11 flex items-center justify-center border border-dashed border-strong rounded-xl text-muted-hub text-xs font-medium bg-white/40 select-none">
                                                                                {readOnly ? 'Sem operadores' : 'Arraste colaboradores aqui'}
                                                                            </div>
                                                                        ) : (
                                                                            assigned.map(colab => (
                                                                                <div
                                                                                    key={`${day.id}-${role.key}-${colab.id}`}
                                                                                    draggable={!readOnly}
                                                                                    onDragStart={(e) => handleDragStart(e, colab, { type: 'daily', dayId: day.id, roleKey: role.key })}
                                                                                    onDragEnd={handleDragEnd}
                                                                                    className="colab-chip bg-surface border border-subtle p-2 rounded-xl shadow-2xs flex items-center justify-between gap-2 transition-all group select-none hover:border-strong cursor-grab active:cursor-grabbing"
                                                                                >
                                                                                    <div className="flex items-center gap-2 min-w-0">
                                                                                        <div className="w-6 h-6 rounded-lg bg-subtle text-secondary-hub font-bold text-xs flex items-center justify-center shrink-0">
                                                                                            {colab.name.charAt(0).toUpperCase()}
                                                                                        </div>
                                                                                        <div className="min-w-0">
                                                                                            <p className="text-xs font-bold text-primary-hub truncate">
                                                                                                {colab.name}
                                                                                            </p>
                                                                                            <span className="text-[10px] text-muted-hub">
                                                                                                {normalizeShift(colab.shift)}
                                                                                            </span>
                                                                                        </div>
                                                                                    </div>

                                                                                    {!readOnly && (
                                                                                        <button
                                                                                            type="button"
                                                                                            onClick={(e) => {
                                                                                                e.stopPropagation();
                                                                                                handleRemoveDaily(day.id, role.key, colab.id);
                                                                                            }}
                                                                                            className="text-muted-hub hover:text-red-600 p-1 rounded-md opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer shrink-0"
                                                                                            title={`Remover ${colab.name}`}
                                                                                        >
                                                                                            <X className="w-3.5 h-3.5" />
                                                                                        </button>
                                                                                    )}
                                                                                </div>
                                                                            ))
                                                                        )}
                                                                    </div>
                                                                )}
                                                            </div>
                                                        );
                                                    })}
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        )
                    ) : (
                        /* ======================================================== */
                        /* MODALIDADE 2: ESCALA DE PLANTÃO (DOMINGOS DO MÊS)        */
                        /* ======================================================== */
                        loadingSunday ? (
                            <div className="flex-1 flex flex-col items-center justify-center p-12">
                                <Loader2 className="w-8 h-8 text-amber-600 animate-spin mb-3" />
                                <span className="text-xs font-bold text-secondary-hub">Carregando escala de plantão...</span>
                            </div>
                        ) : (
                            <div className="flex flex-col">
                                {pending && (
                                    <div className="mb-4 flex items-center justify-between flex-wrap gap-2.5 bg-amber-50 border border-amber-200 text-amber-900 p-3 rounded-2xl">
                                        <div className="flex items-center gap-2.5 min-w-0">
                                            <div className="p-1.5 rounded-lg bg-white/80 shrink-0"><CalendarClock className="w-4 h-4 text-amber-600" /></div>
                                            <p className="text-xs">
                                                <strong className="uppercase tracking-wider">Nova Escala Diária programada.</strong>{' '}
                                                Começa em <strong>{isoToBr(pending.effectiveDate)}</strong> às <strong>00:00</strong> ({formatCountdown(effectiveAtMs(pending.effectiveDate) - now.getTime())}).
                                            </p>
                                        </div>
                                        <button
                                            type="button"
                                            onClick={viewProgramFromPlantao}
                                            className="px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 border shadow-2xs bg-blue-600 hover:bg-blue-700 text-white border-blue-700 cursor-pointer active:scale-95"
                                        >
                                            <CalendarClock className="w-3.5 h-3.5" /> Ver a nova escala
                                        </button>
                                    </div>
                                )}
                            <div className="flex gap-4 pb-4 items-start min-w-max">
                                {sundays.map((sunday) => {
                                    const dateString = formatDateString(sunday);
                                    const autoList = cyclePlantao[dateString] || [];
                                    const assigned = mergePlantao(autoList, sundaySchedule[dateString] || []);
                                    const inCycle = isDateInCycle(cycle, dateString);
                                    const formattedDay = sunday.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
                                    const isHighlighted = dropHighlight === dateString;

                                    return (
                                        <div
                                            key={dateString}
                                            onDragOver={(e) => handleDragOver(e, dateString)}
                                            onDrop={(e) => handleDropSunday(e, dateString)}
                                            className={`w-72 sm:w-80 bg-surface rounded-2xl border shadow-sm flex flex-col shrink-0 overflow-hidden transition-all ${
                                                isHighlighted ? 'border-red-500 ring-2 ring-red-400/40 bg-red-50/20' : 'border-subtle'
                                            }`}
                                        >
                                            {/* Cabeçalho do Domingo */}
                                            <div className="p-3.5 bg-subtle border-b border-subtle flex items-center justify-between">
                                                <div className="flex items-center gap-2">
                                                    <span className="w-8 h-8 rounded-xl bg-red-100 text-red-700 font-black text-xs flex items-center justify-center border border-red-200 font-mono">
                                                        DOM
                                                    </span>
                                                    <div>
                                                        <h3 className="font-black text-sm text-primary-hub tracking-tight">
                                                            Domingo • {formattedDay}
                                                        </h3>
                                                        <span className="text-[11px] text-muted-hub font-mono">
                                                            {dateString}
                                                        </span>
                                                    </div>
                                                </div>

                                                <span className={`text-xs font-bold px-2 py-0.5 rounded-full border ${
                                                    assigned.length > 0
                                                        ? 'bg-amber-100 text-amber-800 border-amber-200'
                                                        : 'bg-red-50 text-red-700 border-red-200 animate-pulse'
                                                }`}>
                                                    {assigned.length} {assigned.length === 1 ? 'plantonista' : 'plantonistas'}
                                                </span>
                                            </div>

                                            {/* Origem dos plantonistas: Escala 5x2 + lançamentos manuais */}
                                            <div className="px-3.5 py-1.5 text-[11px] border-b border-subtle bg-surface flex items-center gap-1.5 text-muted-hub">
                                                <CalendarRange className="w-3 h-3 text-emerald-600 shrink-0" />
                                                {inCycle ? (
                                                    <span>
                                                        <strong className="text-emerald-700">{autoList.length}</strong> da Escala 5x2 · <strong className="text-primary-hub">{assigned.length - autoList.length}</strong> {assigned.length - autoList.length === 1 ? 'extra manual' : 'extras manuais'}
                                                    </span>
                                                ) : (
                                                    <span>
                                                        Fora da Escala 5x2{cycle?.startDate ? ` (${isoToBr(cycle.startDate)} a ${isoToBr(cycle.endDate)})` : ''}: monte à mão
                                                    </span>
                                                )}
                                            </div>

                                            {/* Lista de Plantonistas */}
                                            <div className="p-3 space-y-2 min-h-[160px]">
                                                {assigned.length === 0 ? (
                                                    <div className="h-28 flex flex-col items-center justify-center border-2 border-dashed border-subtle rounded-xl text-center p-3 select-none">
                                                        <AlertCircle className="w-5 h-5 text-muted-hub mb-1" />
                                                        <span className="text-xs font-bold text-muted-hub">
                                                            {readOnly ? 'Sem plantonistas' : 'Nenhum plantonista escalado'}
                                                        </span>
                                                        {!readOnly && (
                                                            <span className="text-[10px] text-muted-hub mt-0.5">
                                                                Arraste colaboradores aqui
                                                            </span>
                                                        )}
                                                    </div>
                                                ) : (
                                                    assigned.map(colab => (
                                                        <div
                                                            key={`${dateString}-${colab.id}`}
                                                            draggable={!readOnly && !colab.auto}
                                                            onDragStart={(e) => handleDragStart(e, colab, { type: 'plantao', dateString })}
                                                            onDragEnd={handleDragEnd}
                                                            className={`colab-chip p-2.5 rounded-xl bg-surface border border-subtle shadow-2xs flex items-center justify-between gap-2 transition-all group select-none border-l-4 ${colab.auto ? 'border-l-emerald-500 cursor-default' : 'border-l-red-500 hover:border-red-300 hover:bg-red-50/20 cursor-grab active:cursor-grabbing'}`}
                                                        >
                                                            <div className="flex items-center gap-2.5 min-w-0">
                                                                <div className="colab-avatar w-7 h-7 rounded-lg bg-red-100 text-red-700 font-black text-xs flex items-center justify-center shrink-0">
                                                                    {colab.name.charAt(0).toUpperCase()}
                                                                </div>
                                                                <div className="min-w-0">
                                                                    <p className="text-xs font-bold text-primary-hub truncate flex items-center gap-1.5">
                                                                        <span className="truncate">{colab.name}</span>
                                                                        {colab.auto && (
                                                                            <span className="text-[9px] font-black px-1 rounded bg-emerald-100 text-emerald-800 border border-emerald-200 shrink-0" title="Trabalha neste domingo pela Escala 5x2 (para alterar, edite a Escala 5x2)">5x2</span>
                                                                        )}
                                                                    </p>
                                                                    <span className={`shift-tag text-[10px] font-semibold px-1.5 py-0.2 rounded border ${SHIFT_BADGES[normalizeShift(colab.shift)] || SHIFT_BADGES.default}`}>
                                                                        {normalizeShift(colab.shift)}
                                                                    </span>
                                                                </div>
                                                            </div>

                                                            {!readOnly && !colab.auto && (
                                                                <button
                                                                    type="button"
                                                                    onClick={() => handleRemoveSunday(dateString, colab.id)}
                                                                    className="text-muted-hub hover:text-red-600 p-1 rounded-md opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer shrink-0"
                                                                    title={`Remover ${colab.name}`}
                                                                >
                                                                    <X className="w-3.5 h-3.5" />
                                                                </button>
                                                            )}
                                                        </div>
                                                    ))
                                                )}
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                            </div>
                        )
                    )}
                </main>
            </div>

            <ProgramScheduleModal
                open={programModalOpen}
                date={programDate}
                minDate={minProgramDate}
                onDateChange={setProgramDate}
                total={countAllocations(programDraft)}
                diff={programDiff}
                replacing={Boolean(pending)}
                saving={savingProgram}
                onConfirm={handleConfirmProgram}
                onClose={() => setProgramModalOpen(false)}
            />
        </div>
    );
};

export default OperationalSchedules;
