import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
    X, Check, AlertTriangle, UserCheck, Eye, Plus, Calendar, Layers, Flag, Clock,
    FileText, Paperclip, ShieldCheck, AlertOctagon, Info, Search
} from 'lucide-react';
import { canUserAssignResponsible, canUserManageWatchers, getTaskAssignee } from '../../types/request.types';
import MarkdownEditor from './form/MarkdownEditor';
import AttachmentField from './form/AttachmentField';
import { deleteAttachment } from '../../services/attachments';
import { useFormDraft } from '../../hooks/useFormDraft';
import { DraftRestoreBanner } from '../common/DraftUi';
import {
    CATEGORIES_CONFIG, TONE_CLASSES, PRIORITIES_CONFIG,
    buildInitialFormState, validateTaskForm, buildTaskPayload, isFormDirty,
    ERROR_FIELD_ORDER, addDaysISO, taskFormKey
} from './form/formConfig';

const FIELD_DOM_ID = {
    title: 'task-title', description: 'task-description', assignee: 'task-assignee', due_date: 'task-due-date',
    needsProtocol: 'task-needs-protocol', analysisProtocol: 'task-analysis-protocol',
    affectedClient: 'task-affected-client', clientName: 'task-client-name', howAffected: 'task-how-affected'
};

// Atalhos de responsável no formulário de abertura
const QUICK_ASSIGNEES = ['Pedro Silva', 'Eduardo Caetano'];
const normName = (v) => String(v || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
const findCollaboratorByName = (list, name) => {
    const target = normName(name);
    return list.find((c) => normName(c.name) === target) || list.find((c) => normName(c.name).startsWith(target)) || null;
};
const collabId = (c) => String(c.id || c.uid || c.email || c.name);

const inputClass = (hasError) => `w-full px-3.5 py-2.5 border rounded-xl outline-none text-sm bg-canvas text-primary-hub placeholder:text-muted-hub transition-all ${hasError ? 'border-rose-400 bg-rose-500/5 focus:ring-2 focus:ring-rose-500' : 'border-subtle focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20'}`;

/** Cartão de seção: título pequeno, ícone e conteúdo. */
function Section({ icon: Icon, iconClass = 'text-rose-500', title, hint, required, children, className = '' }) {
    return (
        <section className={`bg-surface p-4 rounded-2xl border border-subtle shadow-xs space-y-3 ${className}`}>
            <div className="flex items-baseline justify-between gap-2">
                <h4 className="text-xs font-bold text-secondary-hub uppercase tracking-wider flex items-center gap-1.5">
                    {Icon && <Icon className={`w-3.5 h-3.5 ${iconClass}`} aria-hidden="true" />}
                    {title}{required && <span className="text-rose-500"> *</span>}
                </h4>
                {hint && <span className="text-[11px] text-muted-hub">{hint}</span>}
            </div>
            {children}
        </section>
    );
}

function FieldError({ id, message }) {
    if (!message) return null;
    return (
        <p id={id} role="alert" className="text-xs text-rose-600 dark:text-rose-400 flex items-center gap-1 font-medium">
            <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />{message}
        </p>
    );
}

/** Dois botões Sim/Não no mesmo estilo. */
function YesNo({ id, value, onChange, noLabel, yesLabel, yesTone = 'sky', ariaLabel }) {
    const tones = {
        sky: 'bg-sky-500/10 border-sky-500/40 text-sky-600 dark:text-sky-400 ring-1 ring-sky-500/30',
        rose: 'bg-rose-500/10 border-rose-500/40 text-rose-600 dark:text-rose-400 ring-1 ring-rose-500/30',
        emerald: 'bg-emerald-500/10 border-emerald-500/40 text-emerald-600 dark:text-emerald-400 ring-1 ring-emerald-500/30'
    };
    const options = [
        { v: 'Não', label: noLabel, on: tones.emerald },
        { v: 'Sim', label: yesLabel, on: tones[yesTone] }
    ];
    return (
        <div id={id} className="grid grid-cols-2 gap-2" role="radiogroup" aria-label={ariaLabel}>
            {options.map((o) => (
                <button key={o.v} type="button" role="radio" aria-checked={value === o.v} onClick={() => onChange(o.v)}
                    className={`px-3 py-2.5 rounded-xl text-xs font-bold border transition-all cursor-pointer text-left ${value === o.v ? o.on : 'bg-canvas text-secondary-hub border-subtle hover:bg-subtle'}`}>
                    {o.label}
                </button>
            ))}
        </div>
    );
}

function TaskFormBody({ onClose, onSave, editingReport = null, saving = false, user = null, collaborators = [] }) {
    // Estado inicial lido uma vez: o componente é montado de novo a cada abertura (veja TaskFormModal abaixo)
    const [initial] = useState(() => buildInitialFormState(editingReport, user));
    const [form, setForm] = useState(initial);
    const [errors, setErrors] = useState({});
    const [watcherToAdd, setWatcherToAdd] = useState('');
    const [confirmDiscard, setConfirmDiscard] = useState(false);
    const [submitting, setSubmitting] = useState(false);

    const newUploads = useRef([]);          // anexos enviados nesta sessão (apagados se o formulário for descartado)
    const removedSaved = useRef([]);        // anexos já salvos que a pessoa removeu (apagados só depois de salvar)
    const titleRef = useRef(null);
    const bodyRef = useRef(null);           // área que rola; só ela deve rolar (o diálogo tem overflow-hidden)

    const canAssign = canUserAssignResponsible(editingReport, user);
    const canManageWatchers = canUserManageWatchers(editingReport, user);
    const initialAssignee = getTaskAssignee(editingReport);
    const busy = saving || submitting;

    // Rascunho automático da solicitação nova (só textos e escolhas; anexos e visualizadores não entram)
    const draftOf = (f) => { const { attachments, watchers, ...rest } = f; void attachments; void watchers; return rest; };
    const draft = useFormDraft({
        uid: user?.uid,
        formId: 'task-new',
        enabled: !editingReport,
        values: draftOf(form),
        baseline: draftOf(initial),
        busy,
        onRestore: (v) => setForm((prev) => ({ ...prev, ...v, attachments: prev.attachments, watchers: prev.watchers }))
    });
    const category = CATEGORIES_CONFIG.find((c) => c.id === form.type) || CATEGORIES_CONFIG[0];
    const CategoryIcon = category.icon;
    const tone = TONE_CLASSES[category.tone];

    const set = useCallback((field, value, errorKey) => {
        setForm((prev) => ({ ...prev, [field]: value }));
        if (errorKey) setErrors((prev) => (prev[errorKey] ? { ...prev, [errorKey]: '' } : prev));
    }, []);

    // ---------- anexos ----------
    const addAttachment = (att) => {
        newUploads.current.push(att.path);
        setForm((prev) => ({ ...prev, attachments: [...prev.attachments, att] }));
    };
    const removeAttachment = (att) => {
        setForm((prev) => ({ ...prev, attachments: prev.attachments.filter((a) => (a.path || a.id) !== (att.path || att.id)) }));
        if (newUploads.current.includes(att.path)) {
            newUploads.current = newUploads.current.filter((p) => p !== att.path);
            void deleteAttachment(att);        // nunca chegou a ser salvo: apaga já
        } else {
            removedSaved.current.push(att);    // já está no chamado: só apaga depois de salvar
        }
    };

    // ---------- fechar ----------
    const closeAndDeleteUploads = () => {
        form.attachments.filter((a) => newUploads.current.includes(a.path)).forEach((a) => { void deleteAttachment(a); });
        onClose();
    };
    const discardAndClose = () => { draft.clear(); closeAndDeleteUploads(); };
    const requestClose = () => {
        if (busy) return;
        if (isFormDirty(form, initial)) setConfirmDiscard(true);
        else onClose();
    };

    useEffect(() => {
        const t = setTimeout(() => titleRef.current?.focus({ preventScroll: true }), 60);
        return () => clearTimeout(t);
    }, []);

    // ---------- visualizadores ----------
    const addWatcher = (id) => {
        const found = collaborators.find((c) => collabId(c) === String(id));
        if (!found) return;
        const fId = collabId(found).trim();
        const exists = form.watchers.some((w) => String(w.id).toLowerCase() === fId.toLowerCase()
            || (found.email && String(w.email || '').toLowerCase() === String(found.email).toLowerCase())
            || String(w.name || '').toLowerCase() === String(found.name || '').toLowerCase());
        if (!exists) {
            setForm((prev) => ({
                ...prev,
                watchers: [...prev.watchers, {
                    id: fId, uid: String(found.uid || fId), name: String(found.name || found.email || fId),
                    email: String(found.email || ''), role: String(found.role || 'Operacional'),
                    addedAt: new Date().toISOString(), addedBy: user?.name || user?.email || 'Usuário'
                }]
            }));
        }
        setWatcherToAdd('');
    };
    const removeWatcher = (id) => setForm((prev) => ({ ...prev, watchers: prev.watchers.filter((w) => String(w.id) !== String(id)) }));

    // ---------- salvar ----------
    const submit = async () => {
        if (busy) return;
        const found = validateTaskForm(form, { canAssign });
        if (Object.keys(found).length > 0) {
            setErrors(found);
            const first = ERROR_FIELD_ORDER.find((k) => found[k]);
            if (first) {
                const el = document.getElementById(FIELD_DOM_ID[first]);
                const box = bodyRef.current;
                if (el && box) {
                    // scrollIntoView também rola o diálogo (overflow-hidden) e desalinha o cabeçalho: rola só o corpo
                    const offset = el.getBoundingClientRect().top - box.getBoundingClientRect().top;
                    box.scrollTo({ top: Math.max(0, box.scrollTop + offset - box.clientHeight / 3), behavior: 'smooth' });
                    el.focus({ preventScroll: true });
                }
            }
            return;
        }
        setSubmitting(true);
        try {
            const result = await onSave(buildTaskPayload(form, { collaborators, user, editingReport }));
            if (result !== false) {
                removedSaved.current.forEach((a) => { void deleteAttachment(a); });
                newUploads.current = [];
                draft.clear();
            }
        } finally {
            setSubmitting(false);
        }
    };

    // Esc fecha (com aviso se há alterações); Ctrl+Enter salva
    useEffect(() => {
        const onKey = (e) => {
            if (e.key === 'Escape') { if (confirmDiscard) setConfirmDiscard(false); else requestClose(); }
            else if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); void submit(); }
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    });

    const dueFlags = [[1, '+24h'], [2, '+48h'], [3, '+72h'], [5, '+5d']];
    const missing = Object.values(errors).filter(Boolean).length;

    return (
        <div className="fixed inset-0 bg-zinc-950/75 flex items-center justify-center p-2 sm:p-4 z-[90] backdrop-blur-md">
            <div
                role="dialog"
                aria-modal="true"
                aria-labelledby="task-form-modal-title"
                className="relative bg-surface rounded-3xl shadow-2xl w-full max-w-6xl overflow-hidden flex flex-col max-h-[94vh] border border-subtle text-primary-hub animate-in fade-in zoom-in-95 duration-200"
            >
                {/* CABEÇALHO */}
                <div className="px-5 sm:px-6 py-4 flex justify-between items-center gap-3 shrink-0 border-b border-subtle">
                    <div className="flex items-center gap-3 min-w-0">
                        <div className={`p-2.5 rounded-xl border ${tone.badge} flex items-center justify-center shrink-0`}>
                            <CategoryIcon className="w-5 h-5" aria-hidden="true" />
                        </div>
                        <div className="min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                                <h3 id="task-form-modal-title" className="text-base sm:text-lg font-bold text-primary-hub font-brand tracking-tight">
                                    {editingReport ? 'Editar solicitação' : 'Nova solicitação'}
                                </h3>
                                {editingReport && (
                                    <span className="text-[11px] px-2 py-0.5 rounded-lg font-mono bg-subtle border border-subtle text-secondary-hub font-bold">
                                        #{String(editingReport.id).slice(0, 8).toUpperCase()}
                                    </span>
                                )}
                            </div>
                            <p className="text-xs text-secondary-hub truncate">
                                {editingReport ? 'Os campos abaixo já vêm com o que está salvo.' : 'Preencha o essencial à esquerda e os detalhes à direita.'}
                            </p>
                        </div>
                    </div>
                    <button type="button" onClick={requestClose} className="p-2 hover:bg-subtle text-muted-hub hover:text-primary-hub rounded-xl transition-colors cursor-pointer" title="Fechar (Esc)" aria-label="Fechar">
                        <X className="w-5 h-5" />
                    </button>
                </div>

                {/* CORPO */}
                <div ref={bodyRef} className="flex-1 min-h-0 overflow-y-auto bg-canvas p-4 sm:p-5">
                    {draft.pending && (
                        <div className="mb-4">
                            <DraftRestoreBanner pending={draft.pending} onRestore={draft.restore} onDismiss={draft.dismiss} note="Anexos e visualizadores não são guardados." />
                        </div>
                    )}
                    <form id="taskFormModalForm" onSubmit={(e) => { e.preventDefault(); void submit(); }} noValidate
                        className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_340px] gap-4 items-start">

                        {/* COLUNA PRINCIPAL */}
                        <div className="space-y-4 min-w-0">
                            <Section icon={FileText} title="Título" required hint="mínimo 3 caracteres">
                                <input
                                    id="task-title" ref={titleRef} type="text" value={form.title}
                                    onChange={(e) => set('title', e.target.value, 'title')}
                                    placeholder="Ex.: Falha na conexão PON da OLT central"
                                    aria-invalid={!!errors.title} aria-describedby={errors.title ? 'task-title-error' : undefined}
                                    className={`${inputClass(!!errors.title)} font-semibold`}
                                />
                                <FieldError id="task-title-error" message={errors.title} />
                            </Section>

                            <Section icon={FileText} iconClass="text-indigo-500" title="Descrição" required>
                                <MarkdownEditor
                                    id="task-description" value={form.description} error={errors.description} rows={9} disabled={busy}
                                    onChange={(text) => set('description', text, 'description')}
                                    placeholder="Conte o que aconteceu, o que precisa ser feito e como reproduzir. Pode escrever corrido e depois clicar em Formatar com IA."
                                />
                            </Section>

                            <Section icon={Paperclip} iconClass="text-sky-500" title="Anexos" hint="opcional">
                                <AttachmentField
                                    attachments={form.attachments}
                                    onAdd={addAttachment}
                                    onRemove={removeAttachment}
                                    uploader={{ uid: user?.uid || user?.id, name: user?.name || user?.email }}
                                    disabled={busy}
                                />
                            </Section>

                            <Section icon={AlertOctagon} iconClass="text-rose-500" title="Impacto e protocolo">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div className="space-y-2">
                                        <p className="text-xs font-semibold text-secondary-hub">Houve impacto no cliente? <span className="text-rose-500">*</span></p>
                                        <YesNo id="task-affected-client" ariaLabel="Houve impacto no cliente?" value={form.affectedClient}
                                            noLabel="Não, interno" yesLabel="Sim, cliente afetado" yesTone="rose"
                                            onChange={(v) => {
                                                setForm((prev) => ({ ...prev, affectedClient: v, ...(v === 'Não' ? { howAffected: '', clientName: '' } : {}) }));
                                                setErrors((prev) => ({ ...prev, affectedClient: '', howAffected: '', clientName: '' }));
                                            }} />
                                        <FieldError message={errors.affectedClient} />
                                    </div>
                                    <div className="space-y-2">
                                        <p className="text-xs font-semibold text-secondary-hub">É preciso analisar um protocolo ou ID? <span className="text-rose-500">*</span></p>
                                        <YesNo id="task-needs-protocol" ariaLabel="É preciso analisar um protocolo ou ID?" value={form.needsProtocol}
                                            noLabel="Não precisa" yesLabel="Sim, informar" yesTone="sky"
                                            onChange={(v) => {
                                                setForm((prev) => ({ ...prev, needsProtocol: v, ...(v === 'Não' ? { analysisProtocol: '' } : {}) }));
                                                setErrors((prev) => ({ ...prev, needsProtocol: '', analysisProtocol: '' }));
                                            }} />
                                        <FieldError message={errors.needsProtocol} />
                                    </div>
                                </div>

                                {form.needsProtocol === 'Sim' && (
                                    <div className="space-y-1.5">
                                        <label htmlFor="task-analysis-protocol" className="block text-xs font-semibold text-secondary-hub">Protocolo ou ID <span className="text-rose-500">*</span></label>
                                        <input id="task-analysis-protocol" type="text" value={form.analysisProtocol} autoComplete="off" placeholder="Ex.: #984321"
                                            onChange={(e) => set('analysisProtocol', e.target.value, 'analysisProtocol')}
                                            aria-invalid={!!errors.analysisProtocol}
                                            className={`${inputClass(!!errors.analysisProtocol)} font-mono font-bold`} />
                                        <FieldError message={errors.analysisProtocol} />
                                    </div>
                                )}

                                {form.affectedClient === 'Sim' && (
                                    <div className="p-3.5 bg-rose-500/5 rounded-xl border border-rose-500/30 space-y-3">
                                        <div className="space-y-1.5">
                                            <label htmlFor="task-client-name" className="block text-xs font-semibold text-rose-600 dark:text-rose-400">Nome completo do cliente <span className="text-rose-500">*</span></label>
                                            <input id="task-client-name" type="text" value={form.clientName} autoComplete="off" placeholder="Ex.: Maria de Souza Lima"
                                                onChange={(e) => set('clientName', e.target.value, 'clientName')} aria-invalid={!!errors.clientName}
                                                className={inputClass(!!errors.clientName)} />
                                            <FieldError message={errors.clientName} />
                                        </div>
                                        <div className="space-y-1.5">
                                            <label htmlFor="task-how-affected" className="block text-xs font-semibold text-rose-600 dark:text-rose-400">Como o cliente foi afetado? <span className="text-rose-500">*</span></label>
                                            <input id="task-how-affected" type="text" value={form.howAffected} placeholder="Ex.: Ficou sem conexão por cerca de 40 minutos"
                                                onChange={(e) => set('howAffected', e.target.value, 'howAffected')} aria-invalid={!!errors.howAffected}
                                                className={inputClass(!!errors.howAffected)} />
                                            <FieldError message={errors.howAffected} />
                                        </div>
                                    </div>
                                )}
                            </Section>
                        </div>

                        {/* COLUNA LATERAL: DETALHES */}
                        <aside className="space-y-4 lg:sticky lg:top-0 min-w-0" aria-label="Detalhes da solicitação">
                            <Section icon={Layers} title="Tipo" required hint={`SLA ${category.sla}`}>
                                <div className="space-y-1.5" role="radiogroup" aria-label="Tipo da solicitação">
                                    {CATEGORIES_CONFIG.map((cat) => {
                                        const selected = form.type === cat.id;
                                        const Icon = cat.icon;
                                        return (
                                            <button key={cat.id} type="button" role="radio" aria-checked={selected} onClick={() => set('type', cat.id)}
                                                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl border text-left transition-all cursor-pointer ${selected ? TONE_CLASSES[cat.tone].active : 'border-subtle bg-canvas text-secondary-hub hover:bg-subtle'}`}>
                                                <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                                                <span className="text-xs font-bold flex-1 truncate">{cat.label}</span>
                                                <span className="text-[10px] font-semibold opacity-70">{cat.sla}</span>
                                            </button>
                                        );
                                    })}
                                </div>
                                <p className="text-[11px] text-muted-hub">{category.description}</p>
                            </Section>

                            <Section icon={Flag} iconClass="text-amber-500" title="Prioridade e prazo">
                                <div className="grid grid-cols-4 gap-1.5" role="radiogroup" aria-label="Nível de prioridade">
                                    {PRIORITIES_CONFIG.map((p) => (
                                        <button key={p.id} type="button" role="radio" aria-checked={form.priority === p.id} onClick={() => set('priority', p.id)}
                                            className={`py-2 px-1 rounded-xl text-[11px] flex items-center justify-center gap-1 border transition-all cursor-pointer ${form.priority === p.id ? p.active : 'border-subtle bg-canvas text-secondary-hub hover:bg-subtle'}`}>
                                            <span className={`w-1.5 h-1.5 rounded-full ${p.dot} shrink-0`} aria-hidden="true" />
                                            <span className="truncate">{p.label}</span>
                                        </button>
                                    ))}
                                </div>

                                <div className="space-y-1.5">
                                    <div className="flex items-center justify-between">
                                        <label htmlFor="task-due-date" className="text-xs font-semibold text-secondary-hub flex items-center gap-1.5">
                                            <Calendar className="w-3.5 h-3.5 text-sky-500" aria-hidden="true" />Prazo <span className="text-rose-500">*</span>
                                        </label>
                                        <div className="flex items-center gap-1">
                                            {dueFlags.map(([days, label]) => (
                                                <button key={label} type="button" onClick={() => set('dueDate', addDaysISO(days), 'due_date')}
                                                    className="text-[10px] font-semibold px-1.5 py-0.5 rounded-md bg-subtle hover:bg-rose-500/10 hover:text-rose-600 dark:hover:text-rose-400 text-secondary-hub border border-subtle transition-colors cursor-pointer">
                                                    {label}
                                                </button>
                                            ))}
                                        </div>
                                    </div>
                                    <input id="task-due-date" type="date" value={form.dueDate} onChange={(e) => set('dueDate', e.target.value, 'due_date')}
                                        aria-invalid={!!errors.due_date} className={`${inputClass(!!errors.due_date)} font-medium`} />
                                    <FieldError message={errors.due_date} />
                                </div>
                            </Section>

                            <Section icon={UserCheck} iconClass="text-emerald-500" title="Responsável" required={canAssign}>
                                {canAssign ? (
                                    <>
                                        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Atalhos de responsável">
                                            {QUICK_ASSIGNEES.map((q) => {
                                                const match = findCollaboratorByName(collaborators, q);
                                                if (!match) return null;
                                                const active = String(form.assigneeId) === collabId(match);
                                                return (
                                                    <button key={q} type="button" aria-pressed={active} onClick={() => set('assigneeId', collabId(match), 'assignee')}
                                                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold border transition-colors cursor-pointer ${active ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/40' : 'bg-subtle text-secondary-hub border-subtle hover:border-emerald-500/40'}`}>
                                                        <UserCheck className="w-3 h-3" aria-hidden="true" />{match.name}
                                                    </button>
                                                );
                                            })}
                                        </div>
                                        <select id="task-assignee" value={form.assigneeId} onChange={(e) => set('assigneeId', e.target.value, 'assignee')}
                                            aria-invalid={!!errors.assignee} className={inputClass(!!errors.assignee)}>
                                            <option value="">Selecione o responsável…</option>
                                            {collaborators.map((c) => <option key={collabId(c)} value={collabId(c)}>{c.name}{c.role ? ` (${c.role})` : ''}</option>)}
                                        </select>
                                        <FieldError message={errors.assignee} />
                                    </>
                                ) : (
                                    <div className="px-3 py-2.5 rounded-xl bg-subtle border border-subtle text-xs text-secondary-hub font-medium flex items-center gap-2">
                                        <Info className="w-4 h-4 text-muted-hub shrink-0" aria-hidden="true" />
                                        <span>{initialAssignee ? `Atribuído a ${initialAssignee.name}` : 'A liderança faz a triagem e escolhe o responsável.'}</span>
                                    </div>
                                )}
                            </Section>

                            <Section icon={Eye} iconClass="text-indigo-500" title="Quem acompanha" hint={`${form.watchers.length} ${form.watchers.length === 1 ? 'pessoa' : 'pessoas'}`}>
                                {canManageWatchers && (
                                    <div className="flex gap-2">
                                        <select id="task-watchers-select" value={watcherToAdd} aria-label="Adicionar pessoa para acompanhar"
                                            onChange={(e) => { setWatcherToAdd(e.target.value); if (e.target.value) addWatcher(e.target.value); }}
                                            className="flex-1 min-w-0 px-3 py-2 border border-subtle rounded-xl focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20 outline-none text-xs bg-canvas text-primary-hub">
                                            <option value="">Adicionar pessoa…</option>
                                            {collaborators.map((c) => <option key={collabId(c)} value={collabId(c)}>{c.name}{c.role ? ` (${c.role})` : ''}</option>)}
                                        </select>
                                        <button type="button" onClick={() => addWatcher(watcherToAdd)} disabled={!watcherToAdd} aria-label="Incluir"
                                            className="px-3 py-2 bg-subtle hover:bg-rose-500/10 disabled:opacity-40 text-secondary-hub rounded-xl border border-subtle cursor-pointer">
                                            <Plus className="w-3.5 h-3.5" />
                                        </button>
                                    </div>
                                )}
                                {form.watchers.length > 0 ? (
                                    <div className="flex flex-wrap gap-1.5">
                                        {form.watchers.map((w) => (
                                            <span key={w.id} className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-subtle text-primary-hub border border-subtle text-xs font-medium">
                                                <Eye className="w-3 h-3 text-indigo-500 shrink-0" aria-hidden="true" />
                                                <span className="truncate max-w-[130px]">{w.name}</span>
                                                {canManageWatchers && (
                                                    <button type="button" onClick={() => removeWatcher(w.id)} aria-label={`Remover ${w.name}`}
                                                        className="text-muted-hub hover:text-rose-500 cursor-pointer rounded"><X className="w-3 h-3" /></button>
                                                )}
                                            </span>
                                        ))}
                                    </div>
                                ) : (
                                    <p className="text-xs text-muted-hub">Ninguém além dos envolvidos diretos recebe avisos.</p>
                                )}
                            </Section>
                        </aside>
                    </form>
                </div>

                {/* RODAPÉ */}
                <div className="px-4 sm:px-6 py-3.5 bg-surface border-t border-subtle flex flex-col sm:flex-row items-center justify-between gap-3 shrink-0">
                    <div className="flex items-center gap-2 text-xs text-muted-hub w-full sm:w-auto flex-wrap">
                        <Clock className="w-3.5 h-3.5 text-rose-500 shrink-0" aria-hidden="true" />
                        <span>SLA <strong className="text-primary-hub">{category.sla}</strong></span>
                        <span aria-hidden="true">·</span>
                        <span className="flex items-center gap-1">
                            {form.assigneeId
                                ? <><ShieldCheck className="w-3.5 h-3.5 text-emerald-500" aria-hidden="true" /><strong className="text-emerald-600 dark:text-emerald-400">Responsável definido</strong></>
                                : <><Search className="w-3.5 h-3.5 text-amber-500" aria-hidden="true" /><span className="text-amber-600 dark:text-amber-400">Triagem pela liderança</span></>}
                        </span>
                        {missing > 0 && <span role="status" className="font-semibold text-rose-600 dark:text-rose-400">· Faltam {missing} {missing === 1 ? 'campo' : 'campos'}</span>}
                    </div>
                    <div className="flex items-center gap-2.5 w-full sm:w-auto justify-end">
                        <button type="button" onClick={requestClose} disabled={busy}
                            className="px-4 py-2.5 border border-subtle hover:bg-subtle text-secondary-hub rounded-xl font-bold text-xs transition-colors cursor-pointer w-full sm:w-auto disabled:opacity-50">
                            Cancelar
                        </button>
                        <button type="submit" form="taskFormModalForm" disabled={busy} title="Ctrl + Enter"
                            className="px-6 py-2.5 bg-gradient-to-r from-rose-600 to-rose-700 hover:from-rose-500 hover:to-rose-600 text-white rounded-xl font-bold text-xs transition-all shadow-md shadow-rose-950/20 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 active:scale-95 w-full sm:w-auto">
                            {busy ? (
                                <><span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" /><span>Salvando…</span></>
                            ) : (
                                <><Check className="w-4 h-4" aria-hidden="true" /><span>{editingReport ? 'Salvar alterações' : 'Criar solicitação'}</span></>
                            )}
                        </button>
                    </div>
                </div>

                {/* AVISO DE DESCARTE */}
                {confirmDiscard && (
                    <div className="absolute inset-0 z-10 bg-zinc-950/60 backdrop-blur-xs flex items-center justify-center p-4" role="alertdialog" aria-modal="true" aria-labelledby="discard-title">
                        <div className="bg-surface border border-subtle rounded-2xl shadow-2xl max-w-sm w-full p-5 text-center space-y-3">
                            <div className="w-11 h-11 mx-auto rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-600">
                                <AlertTriangle className="w-5 h-5" aria-hidden="true" />
                            </div>
                            <h4 id="discard-title" className="text-sm font-bold text-primary-hub">Sair sem criar a solicitação?</h4>
                            <p className="text-xs text-secondary-hub">
                                {editingReport
                                    ? 'As alterações e os anexos enviados nesta tela serão perdidos.'
                                    : 'O que você escreveu fica guardado como rascunho neste navegador por 7 dias. Os anexos enviados nesta tela são descartados.'}
                            </p>
                            <div className="flex flex-col gap-2 pt-1">
                                <button type="button" autoFocus onClick={() => setConfirmDiscard(false)} className="py-2.5 border border-subtle hover:bg-subtle text-secondary-hub rounded-xl text-xs font-bold cursor-pointer">Continuar editando</button>
                                {!editingReport && (
                                    <button type="button" onClick={closeAndDeleteUploads} className="py-2.5 border border-strong hover:bg-subtle text-primary-hub rounded-xl text-xs font-bold cursor-pointer">Sair e manter rascunho</button>
                                )}
                                <button type="button" onClick={discardAndClose} className="py-2.5 bg-rose-600 hover:bg-rose-500 text-white rounded-xl text-xs font-bold cursor-pointer">Descartar tudo</button>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}

/**
 * Formulário de solicitação / ordem de serviço (Hubdesk v4.32).
 *
 * Antes, o modal ficava sempre montado e os campos só liam o chamado na primeira renderização
 * (quando ainda era nulo), então "Editar" abria o formulário em branco. Agora o corpo só existe com o modal
 * aberto e é recriado a cada chamado (key), então os campos nascem já preenchidos.
 */
export default function TaskFormModal(props) {
    if (!props.isOpen) return null;
    return <TaskFormBody key={taskFormKey(props.editingReport)} {...props} />;
}
