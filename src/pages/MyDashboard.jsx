import React, { useState, useEffect, useMemo, useId } from 'react';
import {
    Clock, Target, RefreshCw, Star, Phone, MessageSquare,
    ShieldCheck, Rocket, User, Hourglass, Users, CheckCircle,
    CheckCircle2, TrendingUp, TrendingDown, CalendarDays, Coffee, Calendar, 
    ChevronRight, LifeBuoy, Activity, Sparkles, Layers, Shield, FileText,
    Spline, LineChart as LineChartIcon, BarChart3, AreaChart as AreaChartIcon, Footprints,
    Plane, CalendarCheck, BellRing, CalendarRange
} from 'lucide-react';
import { subscribeSharedCollection, subscribeSharedDocument } from '../services/dataCache';
import {
    AreaChart, Area, LineChart, Line, BarChart, Bar, Legend,
    XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer
} from 'recharts';
import { timeToDecimal, formatTime } from '../utils/timeCalculations';
import { calculatePerformanceScore, getHuggyStats } from '../utils/scoringCalculations';
import { Card, Badge, StatCard, EmptyState } from '../components/ui';
import { VACATION_YEAR, VACATION_COLLECTION, myVacationSummary, toISO, formatVacationPeriod } from '../utils/vacationSchedule';
import { AGENDA_COLLECTION, upcomingEvents, myResponse, summarizeResponses, formatEventWhen } from '../utils/agenda';
import { BorderBeam } from '../components/magicui';
import { nextAutoSundayOff } from '../utils/sundayDayOff';
import { SCHEDULE_5X2_COLLECTION } from '../utils/schedule5x2';
import { DAILY_SCHEDULE_COLLECTION, DAILY_FIXED_DOC, DAILY_SCHEDULED_DOC, resolveDailySchedule, dayKeyOfIso, findRoleOfPerson, ROLE_LABELS } from '../utils/dailyScheduleProgram';
import { upcomingWorkSundays } from '../utils/sundayPlantao';
import { isShift } from '../utils/shifts';
import { usePermissions } from '../context/PermissionsContext';
import { WEEKLY_SHIFT_STATS_COLLECTION, WEEKLY_SHIFT_STATS_DOC, latestWeekAverageFromStats } from '../utils/weeklyShiftStats';
import {
    SCHEDULE_5X2_CYCLE_DOC, CYCLE_START, isCycleActive, findCycleAssignment, upcomingRestDays, isoToBr, rotationWeekOf, ROTATION_WEEKS
} from '../utils/schedule5x2Cycle';
import MyScale5x2Modal from '../components/dashboard/MyScale5x2Modal';
import { cn } from '../utils/cn';

const formatNextDateInfo = (dateStr, fallbackType = 'folga') => {
    if (!dateStr) {
        return {
            label: fallbackType === 'plantao' ? 'Nenhum agendado' : 'Nenhuma agendada',
            detail: fallbackType === 'plantao' ? 'Sem plantão registrado neste mês' : 'Sem folga registrada para este mês'
        };
    }

    const parts = dateStr.split('-');
    if (parts.length !== 3) {
        return { label: dateStr, detail: 'Data programada' };
    }

    const year = Number(parts[0]);
    const month = Number(parts[1]);
    const day = Number(parts[2]);
    const target = new Date(year, month - 1, day);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    target.setHours(0, 0, 0, 0);

    const diffTime = target.getTime() - today.getTime();
    const diffDays = Math.round(diffTime / (1000 * 60 * 60 * 24));
    const dayFormatted = `${String(day).padStart(2, '0')}/${String(month).padStart(2, '0')}`;
    const weekDays = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
    const weekDay = weekDays[target.getDay()] || '';

    if (diffDays === 0) {
        return {
            label: `Hoje (${dayFormatted})`,
            detail: `${weekDay} • Dia de ${fallbackType === 'plantao' ? 'plantão ativo' : 'descanso programado'}!`,
            isToday: true
        };
    }
    if (diffDays === 1) {
        return {
            label: `Amanhã (${dayFormatted})`,
            detail: `${weekDay} • Próximo ${fallbackType === 'plantao' ? 'plantão' : 'descanso'}`,
            isTomorrow: true
        };
    }
    return {
        label: `Dia ${dayFormatted}`,
        detail: `${weekDay} • em ${diffDays} dias`,
        daysLeft: diffDays
    };
};

const parseDateObj = (dateStr) => {
    if (!dateStr || dateStr === 'Semana Atual' || dateStr === 'Sem data') return 0;
    if (dateStr.includes('/')) {
        const parts = dateStr.split('/');
        if (parts.length === 3) return new Date(parts[2], parts[1] - 1, parts[0]).getTime();
    }
    if (dateStr.includes('-')) {
        const parts = dateStr.split('-');
        if (parts.length === 3) return new Date(parts[0], parts[1] - 1, parts[2]).getTime();
    }
    return 0;
};

const formatChartDate = (dateString) => {
    if (!dateString) return '';
    const parts = dateString.split('/');
    return parts.length === 3 ? `${parts[0]}/${parts[1]}` : dateString;
};

const TrendIndicator = ({ type, current, previous }) => {
    if (!current || !previous) return null;
    let isUp = false;
    let isGood = false;
    if (type === 'tmr') {
        const curVal = timeToDecimal(current);
        const prevVal = timeToDecimal(previous);
        if (curVal === prevVal) return null;
        isUp = curVal > prevVal;
        isGood = curVal < prevVal;
    } else if (type === 'fcr') {
        const curVal = Number(current);
        const prevVal = Number(previous);
        if (curVal === prevVal) return null;
        isUp = curVal > prevVal;
        isGood = curVal > prevVal;
    } else if (type === 'recurrence') {
        const curVal = Number(current);
        const prevVal = Number(previous);
        if (curVal === prevVal) return null;
        isUp = curVal > prevVal;
        isGood = curVal < prevVal;
    }
    return (
        <Badge variant={isGood ? "success" : "danger"} size="sm" icon={isUp ? TrendingUp : TrendingDown}>
            {isGood ? 'Positivo' : 'Atenção'}
        </Badge>
    );
};

// Tipos de gráfico disponíveis para a evolução semanal
const CHART_TYPES = [
    { id: 'smooth', label: 'Suave', icon: Spline },
    { id: 'area', label: 'Área', icon: AreaChartIcon },
    { id: 'line', label: 'Linha', icon: LineChartIcon },
    { id: 'bar', label: 'Barras', icon: BarChart3 },
    { id: 'step', label: 'Degraus', icon: Footprints }
];

const CHART_TYPE_STORAGE_KEY = 'hubdesk_mydashboard_chart_type';

const loadChartType = () => {
    try {
        const saved = localStorage.getItem(CHART_TYPE_STORAGE_KEY);
        return CHART_TYPES.some(t => t.id === saved) ? saved : 'smooth';
    } catch {
        return 'smooth';
    }
};

const TOOLTIP_STYLE = {
    backgroundColor: 'var(--bg-surface)',
    borderColor: 'var(--border-subtle)',
    borderRadius: '12px',
    boxShadow: '0 8px 24px rgba(0,0,0,0.15)',
    color: 'var(--text-primary)'
};

// Gráfico de evolução reutilizável: aceita uma ou mais séries e troca o desenho conforme o tipo escolhido
const EvolutionChart = ({ data, series, type = 'smooth', yFormatter, tooltipFormatter, yDomain }) => {
    const uid = useId().replace(/:/g, '');
    const axisProps = {
        axisLine: false,
        tickLine: false,
        tick: { fill: 'var(--text-muted)', fontSize: 11 }
    };
    const common = { data, margin: { top: 10, right: 10, left: -20, bottom: 0 } };
    const grid = <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border-subtle)" opacity={0.6} />;
    const xAxis = <XAxis dataKey="date" {...axisProps} dy={10} />;
    const yAxis = <YAxis {...axisProps} tickFormatter={yFormatter} domain={yDomain} />;
    const tooltip = <Tooltip contentStyle={TOOLTIP_STYLE} formatter={tooltipFormatter} />;
    const legend = series.length > 1 ? <Legend wrapperStyle={{ fontSize: 11 }} /> : null;

    let chart;
    if (type === 'bar') {
        chart = (
            <BarChart {...common}>
                {grid}{xAxis}{yAxis}{tooltip}{legend}
                {series.map(sr => (
                    <Bar key={sr.key} dataKey={sr.key} name={sr.name} fill={sr.color} radius={[6, 6, 0, 0]} maxBarSize={28} />
                ))}
            </BarChart>
        );
    } else if (type === 'line') {
        chart = (
            <LineChart {...common}>
                {grid}{xAxis}{yAxis}{tooltip}{legend}
                {series.map(sr => (
                    <Line key={sr.key} type="linear" dataKey={sr.key} name={sr.name} stroke={sr.color} strokeWidth={2.5}
                        dot={{ r: 3, strokeWidth: 0, fill: sr.color }} activeDot={{ r: 5 }} connectNulls />
                ))}
            </LineChart>
        );
    } else {
        // 'smooth' (curva suave), 'area' (área reta) e 'step' (degraus) compartilham o desenho de área
        const curve = type === 'smooth' ? 'monotone' : type === 'step' ? 'stepAfter' : 'linear';
        chart = (
            <AreaChart {...common}>
                <defs>
                    {series.map(sr => (
                        <linearGradient key={sr.key} id={`${uid}-${sr.key}`} x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor={sr.color} stopOpacity={0.3} />
                            <stop offset="95%" stopColor={sr.color} stopOpacity={0} />
                        </linearGradient>
                    ))}
                </defs>
                {grid}{xAxis}{yAxis}{tooltip}{legend}
                {series.map(sr => (
                    <Area key={sr.key} type={curve} dataKey={sr.key} name={sr.name} stroke={sr.color} strokeWidth={2.5}
                        fill={`url(#${uid}-${sr.key})`} connectNulls />
                ))}
            </AreaChart>
        );
    }

    return (
        <ResponsiveContainer width="100%" height="100%">
            {chart}
        </ResponsiveContainer>
    );
};

const DashboardCard = ({ title, value, subtitle, goalText, icon, trend }) => (
    <div className="bg-surface rounded-2xl shadow-xs p-5 border border-subtle hover:border-subtle/80 hover:shadow-md transition-all flex flex-col justify-between relative overflow-hidden h-full group">
        <div>
            <div className="flex justify-between items-start mb-2">
                <h3 className="text-[11px] font-bold text-muted-hub uppercase tracking-wider">{title}</h3>
                <div className="icon-3d p-2 bg-subtle rounded-xl border border-subtle text-primary-hub">{icon}</div>
            </div>
            <div className="flex items-baseline gap-2 mt-1">
                <div className="text-2xl lg:text-3xl font-brand font-black tracking-tight text-primary-hub tabular-nums">{value}</div>
                {trend}
            </div>
        </div>
        <div className="mt-3 pt-3 border-t border-subtle flex justify-between items-center text-xs">
            <div className="text-secondary-hub font-medium">{subtitle}</div>
            {goalText && <div className="text-primary-hub font-bold bg-subtle px-2 py-0.5 rounded-lg border border-subtle text-[11px]">{goalText}</div>}
        </div>
    </div>
);

const MyDashboard = ({ currentUserId, currentUser }) => {
    const currentUserName = currentUser?.name;
    const currentUserEmail = currentUser?.email;

    const [loading, setLoading] = useState(Boolean(currentUserId));
    const [globalKpi, setGlobalKpi] = useState({ tmr: '00:00:00', fcr: 0, recurrence: 0 });
    const [prevGlobalKpi, setPrevGlobalKpi] = useState(null);
    const [goals, setGoals] = useState({ tmr: '00:20:00', fcr: 80, recurrence: 20 });
    const [allEvals, setAllEvals] = useState([]);
    const [chartType, setChartType] = useState(loadChartType);
    const [colabsFull, setColabsFull] = useState({});

    const [dailyDocs, setDailyDocs] = useState({ fixed: null, scheduled: null }); // Escala Diária vigente e programada
    const [nextManualSunday, setNextManualSunday] = useState(null);                 // próximo plantão lançado à mão
    const [myManualOffs, setMyManualOffs] = useState([]); // todas as folgas lançadas à mão para mim (datas)
    const [manualNextDayOff, setManualNextDayOff] = useState(null); // próxima folga lançada na Escala de Folgas
    const [sundayAssignments, setSundayAssignments] = useState({}); // plantões de domingo de todos os meses
    const [cycle, setCycle] = useState(null);            // Escala 5x2 (schedule_5x2/cycle)
    const [scaleOpen, setScaleOpen] = useState(false);   // modal "Minha escala 5x2"

    const [reportStats, setReportCounts] = useState({ pending: 0, inProgress: 0, resolved: 0 });
    const [unreadFeedbacks, setUnreadFeedbacks] = useState(0);
    const [myAudits, setMyAudits] = useState([]);
    const [myVacationEntries, setMyVacationEntries] = useState([]);
    const [myAgendaEvents, setMyAgendaEvents] = useState([]);
    const [shiftStats, setShiftStats] = useState(null);

    // Avaliações semanais são privadas (firestore.rules): só a gestão (Supervisor/Líder) e a Qualidade leem as
    // de todos. Os demais baixam só as próprias, e a média do turno vem dos totais agregados (weekly_shift_stats).
    const { isMasterAdmin, normalizedRole } = usePermissions();
    const canReadTeamMetrics = isMasterAdmin || ['gestor', 'supervisor', 'qualidade'].includes(normalizedRole);

    useEffect(() => {
        if (!currentUserId) return;
        const unsubEvals = subscribeSharedCollection("weekly_evaluations", (items) => {
            const evals = [...items]; 
            evals.sort((a, b) => (a.createdAt?.toMillis ? a.createdAt.toMillis() : new Date(a.createdAt || 0).getTime()) - (b.createdAt?.toMillis ? b.createdAt.toMillis() : new Date(b.createdAt || 0).getTime()));
            setAllEvals(evals); 
            setLoading(false);
        }, canReadTeamMetrics ? {} : { where: [['colabId', '==', currentUserId]] }, () => setLoading(false));
        const unsubStats = canReadTeamMetrics
            ? () => {}
            : subscribeSharedDocument(WEEKLY_SHIFT_STATS_COLLECTION, WEEKLY_SHIFT_STATS_DOC, (docData) => setShiftStats(docData || null));
        return () => {
            unsubEvals();
            unsubStats();
        };
    }, [currentUserId, canReadTeamMetrics]);

    useEffect(() => {
        if (!currentUserId) {
            return;
        }

        const unsubSchedule = subscribeSharedDocument(DAILY_SCHEDULE_COLLECTION, DAILY_FIXED_DOC, (docData) => {
            setDailyDocs((prev) => ({ ...prev, fixed: docData || null }));
        });
        const unsubScheduledDaily = subscribeSharedDocument(DAILY_SCHEDULE_COLLECTION, DAILY_SCHEDULED_DOC, (docData) => {
            setDailyDocs((prev) => ({ ...prev, scheduled: docData || null }));
        });

        const unsubSunday = subscribeSharedCollection("sunday_schedules", (items) => {
            const allSundays = {};
            items.forEach((docItem) => Object.assign(allSundays, docItem.assignments || {}));
            setSundayAssignments(allSundays);
            let next = null;
            const today = new Date();
            today.setHours(0, 0, 0, 0);

            items.forEach((docItem) => {
                const assignments = docItem.assignments || {};
                for (const [dateStr, colabs] of Object.entries(assignments)) {
                    if (Array.isArray(colabs) && colabs.some(c => 
                        c.id === currentUserId || 
                        c.uid === currentUserId || 
                        c.firestoreId === currentUserId ||
                        (currentUserName && c.name && c.name.trim().toLowerCase() === currentUserName.trim().toLowerCase())
                    )) {
                        const shiftDate = new Date(dateStr + 'T00:00:00');
                        if (shiftDate >= today) {
                            if (!next || shiftDate < new Date(next)) {
                                next = dateStr;
                            }
                        }
                    }
                }
            });
            setNextManualSunday(next);
        });

        const unsubDayOff = subscribeSharedCollection("day_off_schedules", (items) => {
            let next = null;
            const mine = [];
            const today = new Date();
            today.setHours(0, 0, 0, 0);

            items.forEach((docItem) => {
                const assignments = docItem.assignments || {};
                for (const [dateStr, colabs] of Object.entries(assignments)) {
                    if (Array.isArray(colabs) && colabs.some(c => 
                        c.id === currentUserId || 
                        c.uid === currentUserId || 
                        c.firestoreId === currentUserId ||
                        (currentUserName && c.name && c.name.trim().toLowerCase() === currentUserName.trim().toLowerCase()) ||
                        (currentUserEmail && c.email && c.email.trim().toLowerCase() === currentUserEmail.trim().toLowerCase())
                    )) {
                        mine.push(dateStr);
                        const offDate = new Date(dateStr + 'T00:00:00');
                        if (offDate >= today) {
                            if (!next || offDate < new Date(next + 'T00:00:00')) {
                                next = dateStr;
                            }
                        }
                    }
                }
            });
            setManualNextDayOff(next);
            setMyManualOffs(mine);
        });

        const unsubCycle = subscribeSharedDocument(SCHEDULE_5X2_COLLECTION, SCHEDULE_5X2_CYCLE_DOC, (docData) => {
            setCycle(docData || null);
        });

        const unsubGoals = subscribeSharedDocument("system_settings", "sector_goals", (docData) => {
            if (docData) setGoals(docData);
        });

        const unsubKpi = subscribeSharedCollection("sector_kpis", (items) => {
            const kpis = [...items];
            kpis.sort((a, b) => (b.createdAt?.toMillis ? b.createdAt.toMillis() : new Date(b.createdAt || 0).getTime()) - (a.createdAt?.toMillis ? a.createdAt.toMillis() : new Date(a.createdAt || 0).getTime()));
            if (kpis.length > 0) { 
                setGlobalKpi(kpis[0]); 
                if (kpis.length > 1) setPrevGlobalKpi(kpis[1]); 
            }
        });

        const unsubColabs = subscribeSharedCollection("collaborators", (items) => {
            const map = {}; 
            items.forEach(d => { 
                map[d.id] = d;
                if (d.firestoreId) map[d.firestoreId] = d;
                if (d.uid) map[d.uid] = d;
                if (d.name) map[d.name.trim().toLowerCase()] = d;
            }); 
            setColabsFull(map);
        });

        const unsubReports = subscribeSharedCollection("critical_reports", (items) => {
            let pending = 0; 
            let inProgress = 0; 
            let resolved = 0;
            items.filter(d => d.creatorId === currentUserId).forEach(data => {
                if (data.status === 'Pendente') pending++;
                if (data.status === 'Em Andamento') inProgress++;
                if (data.status === 'Resolvido') resolved++;
            });
            setReportCounts({ pending, inProgress, resolved });
        }, currentUserId ? { where: [['creatorId', '==', currentUserId]] } : {});

        const unsubFeedbacks = subscribeSharedCollection("feedbacks", (items) => {
            let unreadCount = 0;
            items.forEach(data => {
                if ((data.colabId === currentUserId || data.collaboratorId === currentUserId) && !data.read) {
                    unreadCount++;
                }
            });
            setUnreadFeedbacks(unreadCount);
        }, currentUserId ? { where: [['colabId', '==', currentUserId]] } : {});

        const unsubAudits = subscribeSharedCollection("qa_audits", (items) => {
            const fetched = items.filter(d => d.colabId === currentUserId || d.collaboratorId === currentUserId);
            setMyAudits(fetched);
        }, currentUserId ? { where: [['colabId', '==', currentUserId]] } : {});

        // Férias (escala anual) e convites/eventos da Agenda do próprio colaborador
        const unsubVacation = subscribeSharedDocument(VACATION_COLLECTION, String(VACATION_YEAR), (docData) => {
            setMyVacationEntries(Array.isArray(docData?.entries) ? docData.entries : []);
        });
        const unsubAgenda = subscribeSharedCollection(AGENDA_COLLECTION, (items) => {
            setMyAgendaEvents(items);
        }, { where: [['participantIds', 'array-contains', currentUserId]] });

        return () => {
            unsubCycle();
            unsubVacation();
            unsubAgenda();
            unsubKpi();
            unsubGoals(); 
            unsubColabs(); 
            unsubReports(); 
            unsubFeedbacks(); 
            unsubAudits(); 
            unsubSchedule();
            unsubScheduledDaily(); 
            unsubSunday(); 
            unsubDayOff();
        };
    }, [currentUserId, currentUserName, currentUserEmail]);

    const qaStats = useMemo(() => {
        const total = myAudits.length;
        const conformes = myAudits.filter(a => a.status === 'Conforme').length;
        const taxa = total > 0 ? ((conformes / total) * 100).toFixed(1) : "0.0";
        return { total, taxa };
    }, [myAudits]);

    const handleChartType = (id) => {
        setChartType(id);
        try { localStorage.setItem(CHART_TYPE_STORAGE_KEY, id); } catch { /* armazenamento indisponível */ }
    };

    const todayISO = toISO(new Date());

    // Escala 5x2: a partir de 16/12/2026 o cartão de folga olha só o ciclo; antes disso vale a regra antiga
    const cycleActive = isCycleActive(todayISO, cycle);
    const myAssignment = useMemo(
        () => findCycleAssignment(cycle, [currentUserId, currentUser?.uid, currentUser?.firestoreId, currentUser?.id]),
        [cycle, currentUserId, currentUser]
    );
    // Segunda 14/12 e terça 15/12 ainda são da escala antiga: folga se foi lançada para mim, senão trabalha
    const legacyDays = useMemo(() => Object.fromEntries(
        ['2026-12-14', '2026-12-15'].map((iso) => [iso, myManualOffs.includes(iso) ? 'F' : 'T'])
    ), [myManualOffs]);
    const rotationNow = useMemo(() => rotationWeekOf(todayISO), [todayISO]);
    const cycleRest = useMemo(
        () => upcomingRestDays(myAssignment, cycle?.startDate, todayISO, 3),
        [myAssignment, cycle?.startDate, todayISO]
    );

    // Folga antiga (até a véspera da escala 5x2): quem não está no plantão de um domingo folga nele (mesma regra da
    // Escala de Folgas) e vale a data mais próxima. Datas a partir de 16/12 já pertencem à escala 5x2.
    const legacyDayOff = useMemo(() => {
        const isMe = (c) => Boolean(c) && (
            c.id === currentUserId ||
            c.uid === currentUserId ||
            c.firestoreId === currentUserId ||
            (currentUserName && c.name && c.name.trim().toLowerCase() === currentUserName.trim().toLowerCase())
        );
        const auto = currentUserId ? nextAutoSundayOff({ sundayAssignments, isMe }) : null;
        const next = auto && manualNextDayOff ? (auto < manualNextDayOff ? auto : manualNextDayOff) : (auto || manualNextDayOff);
        return next && next < (cycle?.startDate || CYCLE_START) ? next : null;
    }, [sundayAssignments, manualNextDayOff, currentUserId, currentUserName, cycle?.startDate]);

    // Data exibida: depois da virada, só a escala 5x2; antes, a folga antiga e (se não restar nenhuma) a primeira da 5x2
    const nextDayOff = cycleActive ? (cycleRest[0]?.iso || null) : (legacyDayOff || cycleRest[0]?.iso || null);
    const nextDayOffIsCycle = Boolean(nextDayOff) && nextDayOff !== legacyDayOff;
    const nextDayOffIsHoliday = nextDayOffIsCycle && cycleRest[0]?.iso === nextDayOff && cycleRest[0]?.code === 'H';

    // Posto de hoje: usa a escala programada assim que ela entra em vigor (00:00 do dia escolhido)
    const myTaskToday = useMemo(() => {
        const { assignments } = resolveDailySchedule({ fixed: dailyDocs.fixed, scheduled: dailyDocs.scheduled });
        const role = findRoleOfPerson(assignments, dayKeyOfIso(todayISO), [currentUserId]);
        return role ? ROLE_LABELS[role] : null;
    }, [dailyDocs, todayISO, currentUserId]);

    // Próximo plantão: o lançado à mão ou o próximo domingo de trabalho da Escala 5x2 (o que vier primeiro)
    const nextSundayShift = useMemo(() => {
        const fromCycle = upcomingWorkSundays(myAssignment, cycle?.startDate, todayISO, 1)[0] || null;
        if (fromCycle && nextManualSunday) return fromCycle < nextManualSunday ? fromCycle : nextManualSunday;
        return fromCycle || nextManualSunday;
    }, [myAssignment, cycle?.startDate, todayISO, nextManualSunday]);

    const nextSundayInfo = useMemo(() => formatNextDateInfo(nextSundayShift, 'plantao'), [nextSundayShift]);
    const nextDayOffInfo = useMemo(() => {
        if (!nextDayOff && cycleActive) {
            return myAssignment
                ? { label: 'Sem folgas no ciclo', detail: 'Nenhuma folga restante até 28/02' }
                : { label: 'Escala não lançada', detail: 'Sua escala 5x2 ainda não foi publicada' };
        }
        const info = formatNextDateInfo(nextDayOff, 'folga');
        return nextDayOffIsHoliday ? { ...info, detail: `${info.detail} • Feriado` } : info;
    }, [nextDayOff, cycleActive, myAssignment, nextDayOffIsHoliday]);

    // Cartões de Férias e de Agenda
    const vacation = useMemo(() => myVacationSummary(myVacationEntries, currentUserId, todayISO), [myVacationEntries, currentUserId, todayISO]);
    const agenda = useMemo(() => {
        const upcoming = upcomingEvents(myAgendaEvents.filter(e => myResponse(e, currentUserId) !== 'recusado'), todayISO);
        return {
            next: upcoming[0] || null,
            upcomingCount: upcoming.length,
            pending: upcoming.filter(e => myResponse(e, currentUserId) === 'pendente').length
        };
    }, [myAgendaEvents, currentUserId, todayISO]);
    const goToTab = (tab) => window.dispatchEvent(new CustomEvent('HUBDESK_NAVIGATE_TAB', { detail: { tab } }));

    const { myStats, chartData, shiftAvgPts } = useMemo(() => {
        const defaultStats = {
            totalPoints: 0, avgPoints: '0.0', avgTmaTel: '00:00:00', avgTmaHuggy: '00:00:00',
            weeks: 0, avgAproveitamento: null, weightedAproveitamento: null, aproveitamentoWeeks: 0,
            totalHuggyIniciados: 0, totalHuggyFinalizados: 0, avgHuggyFinalizados: '0.0',
            totalFinalizacoes: 0, avgFinalizacoes: '0.0'
        };
        if (allEvals.length === 0) return { myStats: defaultStats, chartData: [], shiftAvgPts: 0 };

        const myEvals = allEvals.filter(e => e.colabId === currentUserId || e.collaboratorId === currentUserId);
        let sumPoints = 0;
        let sumTmaTel = 0;
        let sumTmaHuggy = 0;
        let sumFinalizacoes = 0;
        let sumHuggyVolume = 0;       // finalizados de todos os lançamentos (inclui legado)
        let sumHuggyIniciados = 0;    // apenas lançamentos no formato novo
        let sumHuggyFinalizadosNovo = 0;
        let sumPercentual = 0;
        let weeksWithPercent = 0;
        const formattedChartData = [];

        myEvals.forEach(e => {
            const pts = e.pontuacao ?? calculatePerformanceScore(e);
            const telDec = timeToDecimal(e.TMA_Telefonia); 
            const huggyDec = timeToDecimal(e.TMA_Huggy);
            sumPoints += pts; 
            sumTmaTel += telDec; 
            sumTmaHuggy += huggyDec;
            const hs = getHuggyStats(e);
            const finalizacoes = Number(e.Atendimentos_Finalizados) || 0;
            sumFinalizacoes += finalizacoes;
            sumHuggyVolume += hs.volume;
            if (!hs.legado) {
                sumHuggyIniciados += hs.iniciados;
                sumHuggyFinalizadosNovo += hs.finalizados;
                sumPercentual += hs.percentual;
                weeksWithPercent++;
            }
            formattedChartData.push({
                date: formatChartDate(e.date),
                pontos: pts,
                tmaTelDec: telDec,
                tmaHuggyDec: huggyDec,
                aproveitamento: hs.legado ? null : hs.percentual,
                huggyIniciados: hs.legado ? null : hs.iniciados,
                huggyFinalizados: hs.volume,
                finalizacoes
            });
        });

        const count = myEvals.length || 1;
        const latestDate = allEvals.reduce((max, e) => {
            if (!max) return e.date || '';
            const tE = parseDateObj(e.date);
            const tMax = parseDateObj(max);
            return tE > tMax ? e.date : max;
        }, '');
        const currentWeekAll = allEvals.filter(e => e.date === latestDate);
        const myShift = currentUser?.shift || colabsFull[currentUserId]?.shift;
        const isMyNight = isShift(myShift, 'Encerramento');

        let shiftSum = 0; 
        let shiftCount = 0;
        if (!canReadTeamMetrics) {
            // Sem acesso às avaliações dos colegas: média do turno pelos totais agregados
            const avg = latestWeekAverageFromStats(shiftStats, isMyNight);
            shiftSum = avg;
            shiftCount = avg > 0 ? 1 : 0;
        } else currentWeekAll.forEach(e => {
            const cId = e.colabId || e.collaboratorId;
            let cColab = colabsFull[cId];
            if (!cColab && e.colabName) cColab = colabsFull[e.colabName.trim().toLowerCase()];
            if (!cColab && e.name) cColab = colabsFull[e.name.trim().toLowerCase()];
            const isPeerNight = isShift(cColab?.shift, 'Encerramento');

            // Abertura e Intermediário disputam a mesma média (horário de pico).
            // Encerramento (o antigo Noturno) disputa sua própria média isolada.
            if (isMyNight === isPeerNight) {
                shiftSum += e.pontuacao ?? 0; 
                shiftCount++;
            }
        });

        return {
            myStats: { 
                totalPoints: sumPoints, 
                avgPoints: (sumPoints / count).toFixed(1), 
                avgTmaTel: formatTime(sumTmaTel / count), 
                avgTmaHuggy: formatTime(sumTmaHuggy / count),
                weeks: myEvals.length,
                // Média simples dos percentuais de cada lançamento (somente formato novo)
                avgAproveitamento: weeksWithPercent > 0 ? (sumPercentual / weeksWithPercent).toFixed(1) : null,
                // Aproveitamento ponderado: total finalizados ÷ total iniciados do período
                weightedAproveitamento: sumHuggyIniciados > 0
                    ? Math.min(100, (sumHuggyFinalizadosNovo / sumHuggyIniciados) * 100).toFixed(1)
                    : null,
                aproveitamentoWeeks: weeksWithPercent,
                totalHuggyIniciados: sumHuggyIniciados,
                totalHuggyFinalizados: sumHuggyVolume,
                avgHuggyFinalizados: (sumHuggyVolume / count).toFixed(1),
                totalFinalizacoes: sumFinalizacoes,
                avgFinalizacoes: (sumFinalizacoes / count).toFixed(1)
            },
            chartData: formattedChartData,
            shiftAvgPts: shiftCount > 0 ? Math.round(shiftSum / shiftCount) : 0
        };
    }, [allEvals, currentUserId, currentUser, colabsFull, canReadTeamMetrics, shiftStats]);

    if (loading) {
        return (
            <div className="flex-1 flex flex-col items-center justify-center p-12 bg-canvas h-full">
                <div className="w-9 h-9 border-3 border-rose-500 border-t-transparent rounded-full animate-spin mb-3"></div>
                <span className="text-xs font-semibold text-secondary-hub">Carregando Meu Desempenho...</span>
            </div>
        );
    }

    return (
        <div className="flex-1 p-6 h-full overflow-y-auto bg-canvas">
            {/* Header Executivo de Boas-Vindas e Resumo Rápido */}
            <div className="mb-6 bg-surface p-6 rounded-3xl border border-subtle shadow-xs flex flex-col xl:flex-row justify-between items-start xl:items-center gap-5">
                <div>
                    <div className="flex items-center gap-2 mb-1.5 text-xs font-bold text-rose-500 uppercase tracking-wider">
                        <Activity className="w-4 h-4 text-rose-500" />
                        <span>Espaço Individual • Cockpit de Desempenho</span>
                    </div>
                    <h1 className="font-brand text-2xl font-black text-primary-hub tracking-tight flex items-center gap-2">
                        Meu Desempenho
                    </h1>
                    <p className="text-xs text-secondary-hub mt-1">
                        Olá, <strong className="text-primary-hub">{currentUser?.name || 'Colaborador'}</strong>. Acompanhe suas métricas individuais, tarefas alocadas e escalas da semana.
                    </p>
                </div>

                {/* Pílulas de Ação & Notificações Rápidas do Topo */}
                <div className="flex flex-wrap items-center gap-3 w-full xl:w-auto">
                    {/* Feedbacks Novos */}
                    <div className={cn(
                        "flex items-center gap-3.5 px-4 py-3 rounded-2xl border transition-all",
                        unreadFeedbacks > 0
                            ? "bg-fuchsia-500/10 border-fuchsia-500/30 text-fuchsia-600 dark:text-fuchsia-400 shadow-xs"
                            : "bg-subtle/60 border-subtle text-secondary-hub"
                    )}>
                        <div className={cn(
                            "icon-3d w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border",
                            unreadFeedbacks > 0
                                ? "bg-fuchsia-500/20 text-fuchsia-600 dark:text-fuchsia-300 border-fuchsia-500/30"
                                : "bg-surface text-muted-hub border-subtle"
                        )}>
                            <MessageSquare className="w-5 h-5" />
                        </div>
                        <div>
                            <span className="text-[10px] font-bold uppercase tracking-wider block text-muted-hub">
                                Feedbacks Novos
                            </span>
                            <span className="font-brand text-2xl font-black text-primary-hub leading-none">
                                {unreadFeedbacks}
                            </span>
                        </div>
                    </div>

                    {/* Relatos Pendentes */}
                    <div className={cn(
                        "flex items-center gap-3.5 px-4 py-3 rounded-2xl border transition-all",
                        reportStats.pending > 0
                            ? "bg-amber-500/10 border-amber-500/30 text-amber-600 dark:text-amber-400 shadow-xs"
                            : "bg-subtle/60 border-subtle text-secondary-hub"
                    )}>
                        <div className={cn(
                            "icon-3d w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border",
                            reportStats.pending > 0
                                ? "bg-amber-500/20 text-amber-600 dark:text-amber-300 border-amber-500/30"
                                : "bg-surface text-muted-hub border-subtle"
                        )}>
                            <Clock className="w-5 h-5" />
                        </div>
                        <div>
                            <span className="text-[10px] font-bold uppercase tracking-wider block text-muted-hub">
                                Relatos Pendentes
                            </span>
                            <span className="font-brand text-2xl font-black text-primary-hub leading-none">
                                {reportStats.pending}
                            </span>
                        </div>
                    </div>

                    {/* Relatos Concluídos */}
                    <div className="flex items-center gap-3.5 px-4 py-3 rounded-2xl border border-subtle bg-subtle/60 text-secondary-hub">
                        <div className="icon-3d w-10 h-10 rounded-xl flex items-center justify-center shrink-0 bg-emerald-500/10 text-emerald-600 border border-emerald-500/20">
                            <CheckCircle2 className="w-5 h-5" />
                        </div>
                        <div>
                            <span className="text-[10px] font-bold uppercase tracking-wider block text-muted-hub">
                                Relatos Resolvidos
                            </span>
                            <span className="font-brand text-2xl font-black text-emerald-600 leading-none">
                                {reportStats.resolved}
                            </span>
                        </div>
                    </div>
                </div>
            </div>

            {/* BENTO TRIO: TAREFA HOJE, PRÓXIMO PLANTÃO E PRÓXIMA FOLGA */}
            <div className="mb-6 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
                {/* 1. Minha Tarefa Hoje */}
                <div className="bg-surface p-5 rounded-2xl border border-subtle shadow-xs flex flex-col justify-between hover:border-blue-500/40 hover:shadow-md transition-all group">
                    <div>
                        <div className="flex items-start justify-between mb-3">
                            <div className="space-y-1">
                                <span className="text-[11px] font-bold uppercase tracking-wider text-blue-500 block">
                                    Minha Tarefa Hoje
                                </span>
                                <Badge variant={myTaskToday ? "primary" : "neutral"} size="sm">
                                    {myTaskToday ? 'Escala Ativa' : 'Sem Escala'}
                                </Badge>
                            </div>
                            <div className={cn(
                                "icon-3d w-10 h-10 rounded-xl border flex items-center justify-center shrink-0",
                                myTaskToday 
                                    ? "bg-blue-500/10 text-blue-500 border-blue-500/20" 
                                    : "bg-subtle text-muted-hub border-subtle"
                            )}>
                                {myTaskToday === 'Telefonia' ? (
                                    <Phone className="w-5 h-5" />
                                ) : myTaskToday === 'Huggy' ? (
                                    <MessageSquare className="w-5 h-5" />
                                ) : myTaskToday === 'Apoio' ? (
                                    <LifeBuoy className="w-5 h-5" />
                                ) : (
                                    <CalendarDays className="w-5 h-5" />
                                )}
                            </div>
                        </div>
                        <div className="mt-2">
                            <h3 className="font-brand text-2xl font-black text-primary-hub tracking-tight">
                                {myTaskToday ? (myTaskToday.startsWith('Fila') ? myTaskToday : `Fila de ${myTaskToday}`) : "Sem escala alocada"}
                            </h3>
                            <p className="text-xs text-secondary-hub mt-1 leading-relaxed">
                                {myTaskToday 
                                    ? (myTaskToday === 'Telefonia' ? 'Atendimento receptivo de chamadas de voz' : myTaskToday === 'Huggy' ? 'Atendimento via chat e multicanais' : 'Suporte e apoio operacional às filas')
                                    : 'Nenhum posto fixo alocado para o dia de hoje'}
                            </p>
                        </div>
                    </div>
                    <div className="pt-3 mt-4 border-t border-subtle flex items-center justify-between text-[11px] text-muted-hub font-medium">
                        <span>Escala Semanal Operacional</span>
                        <span className="text-blue-500 font-bold">
                            {myTaskToday ? 'Ativo' : 'Disponível'}
                        </span>
                    </div>
                </div>

                {/* 2. Próximo Plantão */}
                <div className="bg-surface p-5 rounded-2xl border border-subtle shadow-xs flex flex-col justify-between hover:border-amber-500/40 hover:shadow-md transition-all group">
                    <div>
                        <div className="flex items-start justify-between mb-3">
                            <div className="space-y-1">
                                <span className="text-[11px] font-bold uppercase tracking-wider text-amber-500 block">
                                    Próximo Plantão
                                </span>
                                <Badge variant={nextSundayShift ? "warning" : "neutral"} size="sm">
                                    {nextSundayShift ? 'Domingo' : 'Disponível'}
                                </Badge>
                            </div>
                            <div className={cn(
                                "icon-3d w-10 h-10 rounded-xl border flex items-center justify-center shrink-0",
                                nextSundayShift 
                                    ? "bg-amber-500/10 text-amber-500 border-amber-500/20" 
                                    : "bg-subtle text-muted-hub border-subtle"
                            )}>
                                <Users className="w-5 h-5" />
                            </div>
                        </div>
                        <div className="mt-2">
                            <h3 className="font-brand text-2xl font-black text-primary-hub tracking-tight">
                                {nextSundayInfo.label}
                            </h3>
                            <p className="text-xs text-secondary-hub mt-1 leading-relaxed">
                                {nextSundayInfo.detail}
                            </p>
                        </div>
                    </div>
                    <div className="pt-3 mt-4 border-t border-subtle flex items-center justify-between text-[11px] text-muted-hub font-medium">
                        <span>Escalação de Domingo</span>
                        <span className="text-amber-500 font-bold">
                            {nextSundayShift ? 'Escalado' : 'Sem plantão'}
                        </span>
                    </div>
                </div>

                {/* 3. Próxima Folga: dividido em folga já marcada (até 15/12) e Escala 5x2 (vale a partir de 16/12) */}
                <div className="md:col-span-2 bg-surface rounded-2xl border border-subtle shadow-xs flex flex-col justify-between hover:border-emerald-500/40 hover:shadow-md transition-all group">
                    <div className="grid grid-cols-1 sm:grid-cols-2 sm:divide-x divide-subtle">
                        <div className="p-5 flex flex-col">
                            <div className="flex items-start justify-between mb-3">
                                <div className="space-y-1">
                                    <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-500 block">
                                        {cycleActive || nextDayOffIsCycle ? 'Próxima Folga • Escala 5x2' : 'Próxima Folga'}
                                    </span>
                                    <Badge variant={nextDayOff ? "success" : "neutral"} size="sm">
                                        {nextDayOff ? (nextDayOffInfo.isToday ? 'Hoje!' : nextDayOffInfo.isTomorrow ? 'Amanhã' : 'Descanso') : 'A Definir'}
                                    </Badge>
                                </div>
                                <div className="flex items-center gap-2">
                                    <div className={cn(
                                        "icon-3d w-10 h-10 rounded-xl border flex items-center justify-center shrink-0",
                                        nextDayOff
                                            ? "bg-emerald-500/10 text-emerald-500 border-emerald-500/20"
                                            : "bg-subtle text-muted-hub border-subtle"
                                    )}>
                                        <Coffee className="w-5 h-5" />
                                    </div>
                                </div>
                            </div>
                            <div className="mt-2">
                                <h3 className="font-brand text-2xl font-black text-primary-hub tracking-tight">
                                    {nextDayOffInfo.label}
                                </h3>
                                <p className="text-xs text-secondary-hub mt-1 leading-relaxed">
                                    {nextDayOffInfo.detail}
                                </p>
                            </div>
                        </div>

                        <div className="p-5 flex flex-col justify-between border-t border-subtle sm:border-t-0 gap-3">
                            <div>
                                <span className="text-[11px] font-bold uppercase tracking-wider text-sky-500 block">Escala 5x2</span>
                                <Badge variant={cycleActive ? 'success' : 'info'} size="sm" className="mt-1">
                                    {cycleActive ? 'Em vigor' : `Começa dia ${isoToBr(cycle?.startDate || CYCLE_START).slice(0, 5)}`}
                                </Badge>
                                {cycleActive && rotationNow && (
                                    <p className="mt-2 text-xs font-bold text-sky-600 dark:text-sky-400">
                                        Semana {rotationNow.number} de {ROTATION_WEEKS} · {isoToBr(rotationNow.from).slice(0, 5)} a {isoToBr(rotationNow.to).slice(0, 5)}
                                        <span className="block font-medium text-muted-hub">Recomeça na Semana 1 em {isoToBr(rotationNow.restartsOn).slice(0, 5)}</span>
                                    </p>
                                )}
                                {cycleActive && cycleRest.length > 0 ? (
                                    <ul className="mt-3 space-y-1">
                                        {cycleRest.map(({ iso, code }) => {
                                            const info = formatNextDateInfo(iso, 'folga');
                                            return (
                                                <li key={iso} className="flex items-center justify-between gap-2 text-xs">
                                                    <span className="font-bold text-primary-hub">{info.label}</span>
                                                    <span className="text-muted-hub truncate">{info.detail.split(' • ')[0]}{code === 'H' ? ' • Feriado' : ''}</span>
                                                </li>
                                            );
                                        })}
                                    </ul>
                                ) : (
                                    <p className="text-xs text-secondary-hub mt-3 leading-relaxed">
                                        {cycleActive
                                            ? (myAssignment ? 'Nenhuma folga restante neste ciclo.' : 'Sua escala 5x2 ainda não foi publicada.')
                                            : 'A nova escala vale a partir de 16/12. Veja desde já como ficou a sua.'}
                                    </p>
                                )}
                            </div>
                            <button
                                type="button"
                                onClick={() => setScaleOpen(true)}
                                className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-xs font-bold text-white bg-sky-600 hover:bg-sky-500 border border-sky-500/40 shadow-xs transition-colors cursor-pointer"
                            >
                                <CalendarRange className="w-4 h-4" aria-hidden="true" /> Consultar escala 5x2
                            </button>
                        </div>
                    </div>
                    <div className="px-5 py-3 border-t border-subtle flex items-center justify-between text-[11px] text-muted-hub font-medium">
                        <span>{cycleActive || nextDayOffIsCycle ? 'Escala 5x2 (16/12 a 28/02)' : 'Grade Mensal de Folgas'}</span>
                        <span className="text-emerald-500 font-bold">
                            {nextDayOff ? 'Folga programada' : 'Aguardando escala'}
                        </span>
                    </div>
                </div>
            </div>

            <MyScale5x2Modal
                isOpen={scaleOpen}
                onClose={() => setScaleOpen(false)}
                cycle={cycle}
                assignment={myAssignment}
                todayIso={todayISO}
                userName={currentUser?.name}
                legacyDays={legacyDays}
            />

            {/* FÉRIAS E AGENDA */}
            <div className="mb-6 grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* 4. Minhas Férias */}
                <div className="bg-surface p-5 rounded-2xl border border-subtle shadow-xs flex flex-col justify-between hover:border-sky-500/40 hover:shadow-md transition-all group">
                    <div>
                        <div className="flex items-start justify-between mb-3">
                            <div className="space-y-1">
                                <span className="text-[11px] font-bold uppercase tracking-wider text-sky-500 block">Minhas Férias {VACATION_YEAR}</span>
                                <Badge variant={vacation.current ? 'success' : vacation.next ? 'info' : 'neutral'} size="sm">
                                    {vacation.current ? 'De férias agora' : vacation.next ? `Em ${vacation.daysUntilNext} dia(s)` : 'A Definir'}
                                </Badge>
                            </div>
                            <div className={cn(
                                "icon-3d plane-egg cursor-pointer w-10 h-10 rounded-xl border flex items-center justify-center shrink-0",
                                vacation.entries.length ? "bg-sky-500/10 text-sky-500 border-sky-500/20" : "bg-subtle text-muted-hub border-subtle"
                            )}>
                                <Plane className="w-5 h-5" />
                            </div>
                        </div>
                        <div className="mt-2">
                            <h3 className="font-brand text-2xl font-black text-primary-hub tracking-tight">
                                {vacation.current
                                    ? formatVacationPeriod(vacation.current)
                                    : vacation.next
                                        ? formatVacationPeriod(vacation.next)
                                        : 'Sem férias planejadas'}
                            </h3>
                            <p className="text-xs text-secondary-hub mt-1 leading-relaxed">
                                {vacation.entries.length
                                    ? `${vacation.totalDays} dia(s) em ${vacation.entries.length} período(s) na escala de ${VACATION_YEAR}.`
                                    : `Seu nome ainda não aparece na escala de férias de ${VACATION_YEAR}.`}
                            </p>
                        </div>
                    </div>
                    <div className="pt-3 mt-4 border-t border-subtle flex items-center justify-between text-[11px] text-muted-hub font-medium">
                        <span>Escala de Férias</span>
                        <button type="button" onClick={() => goToTab('vacation_schedule')} className="text-sky-500 font-bold hover:underline cursor-pointer inline-flex items-center gap-0.5">
                            Ver escala <ChevronRight className="w-3 h-3" />
                        </button>
                    </div>
                </div>

                {/* 5. Eventos na Agenda */}
                <div className="bg-surface p-5 rounded-2xl border border-subtle shadow-xs flex flex-col justify-between hover:border-violet-500/40 hover:shadow-md transition-all group">
                    <div>
                        <div className="flex items-start justify-between mb-3">
                            <div className="space-y-1">
                                <span className="text-[11px] font-bold uppercase tracking-wider text-violet-500 block">Eventos na Agenda</span>
                                <Badge variant={agenda.pending ? 'warning' : agenda.next ? 'purple' : 'neutral'} size="sm">
                                    {agenda.pending ? `${agenda.pending} convite(s) para responder` : agenda.next ? 'Tudo respondido' : 'Sem eventos'}
                                </Badge>
                            </div>
                            <div className={cn(
                                "icon-3d w-10 h-10 rounded-xl border flex items-center justify-center shrink-0",
                                agenda.pending ? "bg-amber-500/10 text-amber-500 border-amber-500/20"
                                    : agenda.next ? "bg-violet-500/10 text-violet-500 border-violet-500/20" : "bg-subtle text-muted-hub border-subtle"
                            )}>
                                {agenda.pending ? <BellRing className="w-5 h-5" /> : <CalendarCheck className="w-5 h-5" />}
                            </div>
                        </div>
                        <div className="mt-2">
                            <h3 className="font-brand text-2xl font-black text-primary-hub tracking-tight break-words">
                                {agenda.next ? agenda.next.title : 'Nenhum evento marcado'}
                            </h3>
                            <p className="text-xs text-secondary-hub mt-1 leading-relaxed">
                                {agenda.next
                                    ? `${formatEventWhen(agenda.next)}${agenda.next.location ? ` · ${agenda.next.location}` : ''}`
                                    : 'Quando a Gestão marcar um evento com você, ele aparece aqui.'}
                            </p>
                        </div>
                    </div>
                    <div className="pt-3 mt-4 border-t border-subtle flex items-center justify-between text-[11px] text-muted-hub font-medium">
                        <span>{agenda.upcomingCount} evento(s) à frente{agenda.next ? ` · ${summarizeResponses(agenda.next).confirmado} confirmado(s) no próximo` : ''}</span>
                        <button type="button" onClick={() => goToTab('agenda')} className="text-violet-500 font-bold hover:underline cursor-pointer inline-flex items-center gap-0.5">
                            Abrir agenda <ChevronRight className="w-3 h-3" />
                        </button>
                    </div>
                </div>
            </div>

            {/* MINHAS MÉDIAS INDIVIDUAIS */}
            <div className="mb-6">
                <div className="flex items-center gap-2 mb-3">
                    <User className="w-4 h-4 text-rose-500" />
                    <h2 className="text-xs font-bold text-primary-hub uppercase tracking-wider">
                        Minhas Médias & Indicadores Pessoais
                    </h2>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <DashboardCard 
                        title="Pontuação Total" 
                        value={myStats.totalPoints} 
                        subtitle={<span>Média semanal: <strong>{myStats.avgPoints} pts</strong></span>} 
                        icon={<Star className="w-5 h-5 text-emerald-500" />} 
                    />
                    <DashboardCard 
                        title="Média do Meu Turno" 
                        value={shiftAvgPts} 
                        subtitle="Última semana (Equipe)" 
                        icon={<Users className="w-5 h-5 text-blue-500" />} 
                    />
                    <DashboardCard 
                        title="Média TMA Tel" 
                        value={myStats.avgTmaTel} 
                        subtitle="Tempo médio em linha" 
                        icon={<Phone className="w-5 h-5 text-rose-500" />} 
                    />
                    <DashboardCard 
                        title="Média TMA Chat" 
                        value={myStats.avgTmaHuggy} 
                        subtitle="Tempo médio Huggy" 
                        icon={<MessageSquare className="w-5 h-5 text-indigo-500" />} 
                    />
                    <DashboardCard
                        title="Aproveitamento Huggy"
                        value={myStats.avgAproveitamento !== null ? `${myStats.avgAproveitamento}%` : '--'}
                        subtitle={
                            myStats.aproveitamentoWeeks > 0
                                ? <span>{myStats.totalHuggyFinalizados} finalizados de {myStats.totalHuggyIniciados} iniciados ({myStats.weightedAproveitamento}%)</span>
                                : 'Sem lançamentos no novo formato'
                        }
                        goalText={myStats.aproveitamentoWeeks > 0 ? `${myStats.aproveitamentoWeeks} sem.` : undefined}
                        icon={<Target className="w-5 h-5 text-emerald-500" />}
                    />
                    <DashboardCard
                        title="Huggy Finalizados"
                        value={myStats.avgHuggyFinalizados}
                        subtitle={<span>Média semanal • Total: <strong>{myStats.totalHuggyFinalizados}</strong></span>}
                        icon={<MessageSquare className="w-5 h-5 text-blue-500" />}
                    />
                    <DashboardCard
                        title="Finalizações"
                        value={myStats.avgFinalizacoes}
                        subtitle={<span>Média semanal • Total: <strong>{myStats.totalFinalizacoes}</strong></span>}
                        icon={<CheckCircle2 className="w-5 h-5 text-purple-500" />}
                    />
                    <DashboardCard 
                        title="Conformidade QA" 
                        value={`${qaStats.taxa}%`} 
                        subtitle={`Total: ${qaStats.total} auditorias`} 
                        icon={<ShieldCheck className="w-5 h-5 text-amber-500" />} 
                    />
                </div>
            </div>

            {/* KPIS GLOBAIS DE REFERÊNCIA */}
            <div className="mb-6">
                <div className="flex items-center gap-2 mb-3">
                    <Rocket className="w-4 h-4 text-indigo-500" />
                    <h2 className="text-xs font-bold text-primary-hub uppercase tracking-wider">
                        KPIs Globais de Referência do Setor
                    </h2>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <DashboardCard 
                        title="TMR Global" 
                        value={globalKpi.tmr || '00:00:00'} 
                        subtitle="Tempo Médio Resolução" 
                        goalText={`Meta: ≤ ${goals.tmr}`} 
                        icon={<Clock className="w-5 h-5 text-indigo-500" />} 
                        trend={<TrendIndicator type="tmr" current={globalKpi.tmr} previous={prevGlobalKpi?.tmr} />} 
                    />
                    <DashboardCard 
                        title="FCR Global" 
                        value={`${globalKpi.fcr || 0}%`} 
                        subtitle="First Call Resolution" 
                        goalText={`Meta: ≥ ${goals.fcr}%`} 
                        icon={<Target className="w-5 h-5 text-emerald-500" />} 
                        trend={<TrendIndicator type="fcr" current={globalKpi.fcr} previous={prevGlobalKpi?.fcr} />} 
                    />
                    <DashboardCard 
                        title="Reincidência" 
                        value={`${globalKpi.recurrence || 0}%`} 
                        subtitle="Taxa de Retorno" 
                        goalText={`Meta: ≤ ${goals.recurrence}%`} 
                        icon={<Activity className="w-5 h-5 text-blue-500" />} 
                        trend={<TrendIndicator type="recurrence" current={globalKpi.recurrence} previous={prevGlobalKpi?.recurrence} />} 
                    />
                </div>
            </div>

            {/* GRÁFICOS DE EVOLUÇÃO TEMPORAL */}
            <div>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3">
                    <div className="flex items-center gap-2">
                        <TrendingUp className="w-4 h-4 text-emerald-500" />
                        <h2 className="text-xs font-bold text-primary-hub uppercase tracking-wider">
                            Minha Evolução nas Avaliações Semanais
                        </h2>
                    </div>

                    {/* Seletor do tipo de gráfico */}
                    <div className="inline-flex items-center gap-1 bg-subtle p-1 rounded-xl border border-subtle self-start sm:self-auto" role="group" aria-label="Tipo de gráfico">
                        {CHART_TYPES.map((option) => {
                            const { id, label } = option;
                            const Icon = option.icon;
                            return (
                            <button
                                key={id}
                                type="button"
                                onClick={() => handleChartType(id)}
                                aria-pressed={chartType === id}
                                className={cn(
                                    "flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition-all cursor-pointer",
                                    chartType === id
                                        ? "bg-surface text-primary-hub shadow-xs"
                                        : "text-secondary-hub hover:text-primary-hub"
                                )}
                            >
                                <Icon className="w-3.5 h-3.5" />
                                <span className="hidden sm:inline">{label}</span>
                            </button>
                            );
                        })}
                    </div>
                </div>

                {chartData.length === 0 ? (
                    <div className="bg-surface p-12 rounded-2xl border border-subtle shadow-xs text-center text-muted-hub">
                        Nenhuma avaliação registrada ainda para desenhar o gráfico temporal.
                    </div>
                ) : (
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                        <div className="bg-surface p-5 rounded-2xl border border-subtle shadow-xs h-72 flex flex-col">
                            <h3 className="text-xs font-bold text-primary-hub mb-2 shrink-0">Produtividade (Pontos)</h3>
                            <div className="flex-1 min-h-0">
                                <EvolutionChart
                                    data={chartData}
                                    type={chartType}
                                    series={[{ key: 'pontos', name: 'Pontos', color: '#10b981' }]}
                                />
                            </div>
                        </div>

                        <div className="bg-surface p-5 rounded-2xl border border-subtle shadow-xs h-72 flex flex-col">
                            <h3 className="text-xs font-bold text-primary-hub mb-2 shrink-0">Aproveitamento Huggy (%)</h3>
                            <div className="flex-1 min-h-0">
                                <EvolutionChart
                                    data={chartData}
                                    type={chartType}
                                    yDomain={[0, 100]}
                                    yFormatter={(v) => `${v}%`}
                                    tooltipFormatter={(v) => (v === null || v === undefined ? ['--', 'Aproveitamento'] : [`${v}%`, 'Aproveitamento'])}
                                    series={[{ key: 'aproveitamento', name: 'Aproveitamento', color: '#3b82f6' }]}
                                />
                            </div>
                        </div>

                        <div className="bg-surface p-5 rounded-2xl border border-subtle shadow-xs h-72 flex flex-col">
                            <h3 className="text-xs font-bold text-primary-hub mb-2 shrink-0">Finalizações</h3>
                            <div className="flex-1 min-h-0">
                                <EvolutionChart
                                    data={chartData}
                                    type={chartType}
                                    series={[
                                        { key: 'huggyFinalizados', name: 'Huggy finalizados', color: '#8b5cf6' },
                                        { key: 'finalizacoes', name: 'Finalizações', color: '#f59e0b' }
                                    ]}
                                />
                            </div>
                        </div>

                        <div className="bg-surface p-5 rounded-2xl border border-subtle shadow-xs h-72 flex flex-col">
                            <h3 className="text-xs font-bold text-primary-hub mb-2 shrink-0">TMA Telefonia (Minutos)</h3>
                            <div className="flex-1 min-h-0">
                                <EvolutionChart
                                    data={chartData}
                                    type={chartType}
                                    yFormatter={formatTime}
                                    tooltipFormatter={(v) => [formatTime(v), 'TMA Telefonia']}
                                    series={[{ key: 'tmaTelDec', name: 'TMA Telefonia', color: '#3b82f6' }]}
                                />
                            </div>
                        </div>

                        <div className="bg-surface p-5 rounded-2xl border border-subtle shadow-xs h-72 flex flex-col">
                            <h3 className="text-xs font-bold text-primary-hub mb-2 shrink-0">TMA Huggy (Minutos)</h3>
                            <div className="flex-1 min-h-0">
                                <EvolutionChart
                                    data={chartData}
                                    type={chartType}
                                    yFormatter={formatTime}
                                    tooltipFormatter={(v) => [formatTime(v), 'TMA Huggy']}
                                    series={[{ key: 'tmaHuggyDec', name: 'TMA Huggy', color: '#8b5cf6' }]}
                                />
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default MyDashboard;
