import React, { useState, useEffect, useMemo } from 'react';
import { isViewerOnly } from '../services/rbac';
import {
    CalendarDays, Save, Loader2, Users, GripVertical, X, Phone, MessageCircle, LifeBuoy, Hourglass
} from 'lucide-react';
import { VACATION_YEAR, VACATION_COLLECTION, nextVacationStart, toISO, formatBR } from '../utils/vacationSchedule';
import { doc, setDoc } from 'firebase/firestore';
import { db } from '../services/firebase';
import { subscribeSharedCollection, subscribeSharedDocument } from '../services/dataCache';
import { useNotification } from '../context/NotificationContext';

// Dias da semana fixos
const daysOfWeek = [
    { id: 'segunda', label: 'Segunda-feira' },
    { id: 'terca', label: 'Terça-feira' },
    { id: 'quarta', label: 'Quarta-feira' },
    { id: 'quinta', label: 'Quinta-feira' },
    { id: 'sexta', label: 'Sexta-feira' },
    { id: 'sabado', label: 'Sábado' }
];

const roles = [
    { key: 'telefonia', label: 'Telefonia', icon: <Phone className="w-3.5 h-3.5" />, color: 'blue' },
    { key: 'huggy', label: 'Huggy', icon: <MessageCircle className="w-3.5 h-3.5" />, color: 'purple' },
    { key: 'apoio', label: 'Apoio', icon: <LifeBuoy className="w-3.5 h-3.5" />, color: 'emerald' }
];

const DailySchedule = ({ readOnly = false }) => {
    const { showToast } = useNotification();
    
    const [collaborators, setCollaborators] = useState([]);
    const [schedule, setSchedule] = useState({});
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    // Estado do Drag and Drop
    const [draggedItem, setDraggedItem] = useState(null);

    // ID Fixo para a escala padrão
    const documentId = "fixed_schedule";

    // 1. Busca os colaboradores via cache compartilhado
    useEffect(() => {
        if (!readOnly) {
            const unsubColabs = subscribeSharedCollection("collaborators", (items) => {
                const colabs = [];
                items.forEach(d => {
                    if (d.active !== false && !isViewerOnly(d)) colabs.push(d);
                });
                colabs.sort((a, b) => (a.name || '').localeCompare(b.name || ''));
                setCollaborators(colabs);
            });
            return () => unsubColabs();
        }
    }, [readOnly]);

    // 2. Busca a escala fixa via cache compartilhado
    useEffect(() => {
        const unsub = subscribeSharedDocument("daily_schedules", documentId, (docData) => {
            if (docData && docData.assignments) {
                setSchedule(docData.assignments);
            } else {
                setSchedule({});
            }
            setLoading(false);
        });

        return () => unsub();
    }, [documentId]);

    // 3. Férias: a escala padrão vale até o início das primeiras férias de um colaborador
    const [vacationEntries, setVacationEntries] = useState([]);
    useEffect(() => {
        const unsub = subscribeSharedDocument(VACATION_COLLECTION, String(VACATION_YEAR), (data) => {
            setVacationEntries(Array.isArray(data?.entries) ? data.entries : []);
        });
        return () => unsub();
    }, []);

    const nextChange = useMemo(
        () => nextVacationStart(vacationEntries, toISO(new Date())),
        [vacationEntries]
    );

    // --- SALVAR NO FIREBASE ---
    const handleSave = async () => {
        if (readOnly) return;
        setSaving(true);
        try {
            await setDoc(doc(db, "daily_schedules", documentId), {
                type: "fixed",
                assignments: schedule,
                updatedAt: new Date()
            });
            showToast("Escala diária salva com sucesso!", "success");
        } catch {
            showToast("Erro ao salvar escala.", "error");
        } finally {
            setSaving(false);
        }
    };

    // --- LÓGICA DE DRAG AND DROP ---
    // sourceDay e sourceRole indicam de onde o colaborador está vindo (null se vier da barra lateral)
    const handleDragStart = (e, colab, sourceDay, sourceRole) => {
        if (readOnly) return;
        setDraggedItem({ colab, sourceDay, sourceRole });
        e.dataTransfer.effectAllowed = "move";
        setTimeout(() => { e.target.style.opacity = '0.5'; }, 0);
    };

    const handleDragEnd = (e) => {
        if (readOnly) return;
        e.target.style.opacity = '1';
        setDraggedItem(null);
    };

    const handleDragOver = (e) => {
        if (readOnly) return;
        e.preventDefault();
        e.dataTransfer.dropEffect = "move";
    };

    const handleDrop = (e, targetDay, targetRole) => {
        if (readOnly) return;
        e.preventDefault();
        if (!draggedItem) return;

        const { colab, sourceDay, sourceRole } = draggedItem;

        // Se soltou exatamente no mesmo lugar de onde saiu, ignora
        if (sourceDay === targetDay && sourceRole === targetRole) return;

        setSchedule((prev) => {
            const newSchedule = JSON.parse(JSON.stringify(prev));

            // Remove o colaborador de onde ele estava
            if (sourceDay !== null && sourceRole !== null) {
                if (newSchedule[sourceDay] && newSchedule[sourceDay][sourceRole]) {
                    newSchedule[sourceDay][sourceRole] = newSchedule[sourceDay][sourceRole].filter(c => c.id !== colab.id);
                }
            }

            // Se o alvo for a barra lateral (remover da escala), o alvo será null
            if (targetDay === null) return newSchedule;

            // Garante que a estrutura do dia e função exista
            if (!newSchedule[targetDay]) newSchedule[targetDay] = { telefonia: [], huggy: [], apoio: [] };
            if (!newSchedule[targetDay][targetRole]) newSchedule[targetDay][targetRole] = [];

            // Evita duplicidade no mesmo dia (remove de outras funções no mesmo dia)
            newSchedule[targetDay].telefonia = newSchedule[targetDay].telefonia?.filter(c => c.id !== colab.id) || [];
            newSchedule[targetDay].huggy = newSchedule[targetDay].huggy?.filter(c => c.id !== colab.id) || [];
            newSchedule[targetDay].apoio = newSchedule[targetDay].apoio?.filter(c => c.id !== colab.id) || [];

            // Adiciona no novo local
            newSchedule[targetDay][targetRole].push(colab);

            return newSchedule;
        });
    };

    const removeColab = (dayId, role, colabId) => {
        if (readOnly) return;
        setSchedule(prev => {
            const newSchedule = JSON.parse(JSON.stringify(prev));
            if (newSchedule[dayId] && newSchedule[dayId][role]) {
                newSchedule[dayId][role] = newSchedule[dayId][role].filter(c => c.id !== colabId);
            }
            return newSchedule;
        });
    };

    if (loading && collaborators.length === 0) {
        return <div className="flex-1 flex items-center justify-center bg-subtle h-full"><Loader2 className="w-8 h-8 text-red-600 animate-spin" /></div>;
    }

    return (
        <div className="flex-1 p-6 h-full overflow-y-auto bg-subtle flex flex-col">
            <header className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 gap-4 shrink-0">
                <div>
                    <div className="flex items-center gap-2 mb-1 text-xs font-semibold text-rose-500 uppercase tracking-wider">
    <CalendarDays className="w-3.5 h-3.5" />
    <span>Escalas &amp; Plantões</span>
</div>
<h1 className="font-brand text-2xl sm:text-3xl font-bold text-primary-hub tracking-tight">Escala Diária (Padrão)</h1>
                    <p className="text-xs text-secondary-hub mt-0.5">
                        {readOnly ? "Consulte a distribuição de canais de atendimento padrão da equipe." : "Arraste os colaboradores para definir a escala padrão de Voz, Chat ou Apoio."}
                    </p>
                </div>
                
                <div className="flex items-center gap-4 w-full md:w-auto">
                    {!readOnly && (
                        <button 
                            onClick={handleSave}
                            disabled={saving || loading}
                            className="flex items-center justify-center gap-2 px-6 py-2.5 bg-red-600 text-white rounded-lg hover:bg-red-700 font-bold transition-colors disabled:opacity-70 shadow-sm shrink-0"
                        >
                            {saving ? <Loader2 className="w-5 h-5 animate-spin" /> : <Save className="w-5 h-5" />}
                            Salvar Escala Padrão
                        </button>
                    )}
                </div>
            </header>

            {nextChange && (
                <div className="mb-4 shrink-0 flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-amber-900" role="status">
                    <Hourglass className="w-5 h-5 mt-0.5 shrink-0 text-amber-600" />
                    <p className="text-sm leading-snug">
                        {nextChange.daysUntil === 0 ? (
                            <><strong>Hoje</strong> começa a primeira férias ({formatBR(nextChange.start)}): esta escala precisa ser alterada.</>
                        ) : (
                            <>Faltam <strong>{nextChange.daysUntil} {nextChange.daysUntil === 1 ? 'dia' : 'dias'}</strong> para a próxima alteração desta escala.</>
                        )}
                        {' '}
                        <span className="text-amber-800/80">
                            Ela vale até o início das próximas férias ({formatBR(nextChange.start)}{nextChange.names.length ? ` · ${nextChange.names.join(', ')}` : ''}).
                        </span>
                    </p>
                </div>
            )}

            <div className="flex flex-col lg:flex-row gap-6 flex-1 min-h-0">
                {/* LADO ESQUERDO: Colaboradores Disponíveis */}
                {!readOnly && (
                    <div 
                        className="w-full lg:w-72 bg-surface rounded-xl border border-subtle shadow-sm flex flex-col overflow-hidden shrink-0"
                        onDragOver={handleDragOver}
                        onDrop={(e) => handleDrop(e, null, null)} // Soltar aqui remove
                    >
                        <div className="p-4 border-b border-subtle bg-zinc-950 text-white flex items-center gap-2">
                            <Users className="w-5 h-5 text-red-500" />
                            <h3 className="font-bold">Equipe Ativa</h3>
                        </div>
                        
                        <div className="p-3 overflow-y-auto flex-1 space-y-2 bg-subtle">
                            <p className="text-[11px] text-secondary-hub mb-3 text-center leading-tight">
                                Arraste os cards para as funções nos dias da semana.
                            </p>
                            {collaborators.map(colab => (
                                <div 
                                    key={colab.id}
                                    draggable
                                    onDragStart={(e) => handleDragStart(e, colab, null, null)}
                                    onDragEnd={handleDragEnd}
                                    className="bg-surface border border-subtle p-2.5 rounded-lg shadow-sm flex items-center gap-3 cursor-grab hover:border-red-300 hover:shadow-md transition-all group"
                                >
                                    <GripVertical className="w-4 h-4 text-muted-hub group-hover:text-red-400 shrink-0" />
                                    <div className="overflow-hidden">
                                        <p className="font-bold text-[13px] text-primary-hub truncate" title={colab.name}>{colab.name}</p>
                                        <p className="text-[9px] text-secondary-hub uppercase">{colab.shift || 'Sem turno'}</p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {/* LADO DIREITO: Kanban Diário (Fixo) */}
                <div className={`flex-1 flex overflow-x-auto gap-4 pb-4 ${readOnly ? 'justify-start' : ''}`}>
                    {loading ? (
                        <div className="flex-1 flex items-center justify-center"><Loader2 className="w-8 h-8 text-red-600 animate-spin" /></div>
                    ) : (
                        daysOfWeek.map((day) => {
                            const dayData = schedule[day.id] || { telefonia: [], huggy: [], apoio: [] };

                            return (
                                <div key={day.id} className="w-72 bg-subtle rounded-xl border border-subtle shadow-inner flex flex-col shrink-0 overflow-hidden">
                                    <div className="p-3 bg-surface border-b border-subtle flex justify-between items-center shrink-0">
                                        <h3 className="font-black text-primary-hub">{day.label}</h3>
                                    </div>
                                    
                                    <div className="flex-1 overflow-y-auto p-2 space-y-3">
                                        {/* Zonas de Drop (Telefonia, Huggy, Apoio) */}
                                        {roles.map(role => {
                                            const assigned = dayData[role.key] || [];
                                            const bgColors = {
                                                blue: 'bg-blue-50 border-blue-200',
                                                purple: 'bg-purple-50 border-purple-200',
                                                emerald: 'bg-emerald-50 border-emerald-200'
                                            };
                                            const textColors = {
                                                blue: 'text-blue-800',
                                                purple: 'text-purple-800',
                                                emerald: 'text-emerald-800'
                                            };

                                            return (
                                                <div 
                                                    key={role.key}
                                                    onDragOver={!readOnly ? handleDragOver : undefined}
                                                    onDrop={!readOnly ? (e) => handleDrop(e, day.id, role.key) : undefined}
                                                    className={`rounded-xl border p-2 flex flex-col ${bgColors[role.color]}`}
                                                >
                                                    <div className={`flex items-center justify-between mb-2 px-1 ${textColors[role.color]}`}>
                                                        <span className="flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider">
                                                            {role.icon} {role.label}
                                                        </span>
                                                        <span className="text-[10px] font-bold bg-white/60 px-1.5 py-0.5 rounded">
                                                            {assigned.length}
                                                        </span>
                                                    </div>

                                                    <div className="space-y-1.5 min-h-[40px]">
                                                        {assigned.length === 0 ? (
                                                            <div className="h-10 flex items-center justify-center border border-dashed border-black/10 rounded-lg text-black/30 text-[10px] font-medium">
                                                                {readOnly ? '-' : 'Arraste aqui'}
                                                            </div>
                                                        ) : (
                                                            assigned.map((colab) => (
                                                                <div 
                                                                    key={`${day.id}-${role.key}-${colab.id}`}
                                                                    draggable={!readOnly}
                                                                    onDragStart={!readOnly ? (e) => handleDragStart(e, colab, day.id, role.key) : undefined}
                                                                    onDragEnd={!readOnly ? handleDragEnd : undefined}
                                                                    className={`bg-surface border border-black/10 p-2 rounded-lg shadow-sm flex justify-between items-center transition-all group ${!readOnly ? 'cursor-grab hover:shadow-md' : 'cursor-default'}`}
                                                                >
                                                                    <div className="overflow-hidden pr-1">
                                                                        <p className="font-bold text-[11px] text-primary-hub truncate" title={colab.name}>{colab.name}</p>
                                                                        <p className="text-[9px] text-muted-hub uppercase leading-none mt-0.5">{colab.shift}</p>
                                                                    </div>
                                                                    {!readOnly && (
                                                                        <button 
                                                                            onClick={() => removeColab(day.id, role.key, colab.id)}
                                                                            className="p-1 text-muted-hub hover:text-red-600 hover:bg-red-50 rounded transition-colors opacity-0 group-hover:opacity-100 shrink-0"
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
                            );
                        })
                    )}
                </div>
            </div>
        </div>
    );
};

export default DailySchedule;