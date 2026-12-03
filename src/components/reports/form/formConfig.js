import { Bug, CheckSquare, Monitor, Building, Sparkles } from 'lucide-react';
import {
    TASK_TYPES,
    normalizeCategory,
    getTaskOriginDepartment,
    getTaskAssignee,
    getTaskWatchers,
    validateProtocolAndClient
} from '../../../types/request.types';

/** Categorias da solicitação, com SLA e cores. */
export const CATEGORIES_CONFIG = [
    { id: 'error_analysis', label: 'Análise de Erro', shortLabel: 'Erro', icon: Bug, sla: '48h', description: 'Falhas, divergências ou bugs', tone: 'rose' },
    { id: 'task', label: 'Tarefa', shortLabel: 'Tarefa', icon: CheckSquare, sla: '48h', description: 'Ordens de serviço e rotinas técnicas', tone: 'sky' },
    { id: 'system_improvement', label: 'Melhoria de Sistema', shortLabel: 'Sistema', icon: Monitor, sla: '120h', description: 'Automações, novas funções e ERP', tone: 'indigo' },
    { id: 'facility_improvement', label: 'Melhoria de Ambiente', shortLabel: 'Ambiente', icon: Building, sla: '72h', description: 'Ergonomia, mobiliário e infraestrutura', tone: 'emerald' },
    { id: 'other', label: 'Outros', shortLabel: 'Outros', icon: Sparkles, sla: '72h', description: 'Comunicados e demandas não listadas', tone: 'purple' }
];

/** Classes por tom (escritas por extenso para o Tailwind encontrá-las). */
export const TONE_CLASSES = {
    rose: { active: 'border-rose-500 bg-rose-500/10 text-rose-600 dark:text-rose-400 ring-1 ring-rose-500/30', badge: 'bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-500/30' },
    sky: { active: 'border-sky-500 bg-sky-500/10 text-sky-600 dark:text-sky-400 ring-1 ring-sky-500/30', badge: 'bg-sky-500/15 text-sky-600 dark:text-sky-400 border-sky-500/30' },
    indigo: { active: 'border-indigo-500 bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 ring-1 ring-indigo-500/30', badge: 'bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 border-indigo-500/30' },
    emerald: { active: 'border-emerald-500 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 ring-1 ring-emerald-500/30', badge: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30' },
    purple: { active: 'border-purple-500 bg-purple-500/10 text-purple-600 dark:text-purple-400 ring-1 ring-purple-500/30', badge: 'bg-purple-500/15 text-purple-600 dark:text-purple-400 border-purple-500/30' }
};

export const PRIORITIES_CONFIG = [
    { id: 'Baixa', label: 'Baixa', dot: 'bg-emerald-500', active: 'border-emerald-500/50 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-bold ring-1 ring-emerald-500/30' },
    { id: 'Normal', label: 'Normal', dot: 'bg-sky-500', active: 'border-sky-500/50 bg-sky-500/10 text-sky-600 dark:text-sky-400 font-bold ring-1 ring-sky-500/30' },
    { id: 'Alta', label: 'Alta', dot: 'bg-amber-500', active: 'border-amber-500/50 bg-amber-500/10 text-amber-600 dark:text-amber-400 font-bold ring-1 ring-amber-500/30' },
    { id: 'Crítica', label: 'Crítica', dot: 'bg-rose-600', active: 'border-rose-500/60 bg-rose-500/15 text-rose-600 dark:text-rose-400 font-bold ring-1 ring-rose-500/40' }
];

/** Datas no fuso do navegador (toISOString usa UTC e, à noite, devolveria o dia seguinte). */
export const toLocalISODate = (date = new Date()) =>
    `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

export const addDaysISO = (days, from = new Date()) => {
    const d = new Date(from.getFullYear(), from.getMonth(), from.getDate() + days);
    return toLocalISODate(d);
};

/**
 * Valores iniciais do formulário. Com `editingReport`, vêm preenchidos com o que já está salvo.
 * Em um chamado novo, começam vazios (prazo = hoje).
 */
export const buildInitialFormState = (editingReport = null, user = null, today = toLocalISODate()) => {
    const assignee = getTaskAssignee(editingReport);
    const protocol = editingReport?.analysisProtocol || editingReport?.metadata?.analysisProtocol || '';
    return {
        title: editingReport?.title || '',
        type: normalizeCategory(editingReport?.category || editingReport?.type || 'task'),
        priority: editingReport?.priority || 'Normal',
        dueDate: editingReport?.due_date || editingReport?.dueDate || editingReport?.date || today,
        assigneeId: assignee?.id || '',
        watchers: getTaskWatchers(editingReport),
        affectedClient: editingReport?.affectedClient || editingReport?.metadata?.affectedClient || (editingReport ? 'Não' : ''),
        howAffected: editingReport?.howAffected || editingReport?.metadata?.howAffected || '',
        clientName: editingReport?.clientName || editingReport?.metadata?.clientName || '',
        needsProtocol: editingReport?.needsProtocol || editingReport?.metadata?.needsProtocol || (protocol ? 'Sim' : (editingReport ? 'Não' : '')),
        analysisProtocol: protocol,
        description: editingReport?.description || '',
        attachments: Array.isArray(editingReport?.attachments) ? editingReport.attachments : [],
        // setor de origem não tem campo na tela: só preserva o que já existe
        originDepartment: getTaskOriginDepartment(editingReport) || editingReport?.department || user?.department || ''
    };
};

/** Confere os campos. Devolve { campo: 'mensagem' } (vazio quando está tudo certo). */
export const validateTaskForm = (form, { canAssign = false } = {}) => {
    const errors = {};
    const title = form.title.trim();
    const description = form.description.trim();

    if (!title) errors.title = 'O título é obrigatório.';
    else if (title.length < 3) errors.title = 'O título deve ter no mínimo 3 caracteres.';

    if (canAssign && !form.assigneeId) errors.assignee = 'Selecione quem será o responsável.';
    if (!String(form.dueDate || '').trim()) errors.due_date = 'Informe o prazo de entrega.';
    if (!form.needsProtocol) errors.needsProtocol = 'Informe se é preciso analisar um protocolo ou ID.';
    if (!form.affectedClient) errors.affectedClient = 'Informe se houve impacto no cliente.';

    Object.assign(errors, validateProtocolAndClient({
        needsProtocol: form.needsProtocol,
        analysisProtocol: form.analysisProtocol,
        affectedClient: form.affectedClient,
        clientName: form.clientName
    }));

    if (form.affectedClient === 'Sim' && !form.howAffected.trim()) {
        errors.howAffected = 'Descreva brevemente como o cliente foi afetado.';
    }

    if (!description) errors.description = 'A descrição é obrigatória.';
    else if (description.length < 5) errors.description = 'A descrição deve ter no mínimo 5 caracteres.';

    return errors;
};

/** Ordem em que os erros aparecem na tela, para levar o foco ao primeiro. */
export const ERROR_FIELD_ORDER = ['title', 'description', 'assignee', 'due_date', 'needsProtocol', 'analysisProtocol', 'affectedClient', 'clientName', 'howAffected'];

/** Monta o texto/objeto do responsável a partir da lista de colaboradores. */
export const resolveAssignee = (form, collaborators, user, initialAssignee) => {
    if (!form.assigneeId) return null;
    const match = collaborators.find((c) => String(c.id || c.uid) === String(form.assigneeId));
    if (match) {
        const id = String(match.id || match.uid || match.email || match.name).trim();
        return {
            id,
            uid: String(match.uid || id),
            name: String(match.name || match.email || id),
            email: String(match.email || ''),
            role: String(match.role || 'Operacional'),
            assignedAt: new Date().toISOString(),
            assignedBy: user?.name || user?.email || 'Liderança'
        };
    }
    if (initialAssignee && String(initialAssignee.id) === String(form.assigneeId)) return initialAssignee;
    return null;
};

/** Payload gravado no chamado (mesmos campos de antes, mais `attachments`). */
export const buildTaskPayload = (form, { collaborators = [], user = null, editingReport = null } = {}) => {
    const title = form.title.trim();
    const department = form.originDepartment.trim();
    const dueDate = form.dueDate.trim();
    const typeLabel = TASK_TYPES.find((t) => t.id === form.type)?.label || 'Tarefa';
    const assignee = resolveAssignee(form, collaborators, user, getTaskAssignee(editingReport));
    const affected = form.affectedClient === 'Sim';
    const howAffected = affected ? form.howAffected.trim() : '';
    const clientName = affected ? form.clientName.trim().replace(/\s+/g, ' ') : '';
    const analysisProtocol = form.needsProtocol === 'Sim' ? form.analysisProtocol.trim() : '';

    return {
        title,
        description: form.description.trim(),
        originDepartment: department,
        department,
        category: form.type,
        type: typeLabel,
        priority: form.priority,
        due_date: dueDate,
        date: dueDate,
        affectedClient: form.affectedClient,
        howAffected,
        clientName,
        needsProtocol: form.needsProtocol,
        analysisProtocol,
        assignedTo: assignee,
        assigned_to: assignee ? assignee.id : null,
        assignedToId: assignee ? assignee.id : null,
        assignedToName: assignee ? assignee.name : null,
        assignedToEmail: assignee ? assignee.email : null,
        watchers: form.watchers,
        watcherIds: form.watchers.map((w) => w.id),
        attachments: form.attachments,
        metadata: {
            ...(editingReport?.metadata || {}),
            originDepartment: department,
            department,
            category: form.type,
            type: typeLabel,
            affectedClient: form.affectedClient,
            howAffected,
            clientName,
            needsProtocol: form.needsProtocol,
            analysisProtocol,
            due_date: dueDate
        },
        updatedAt: new Date()
    };
};

/** O formulário foi alterado em relação ao ponto de partida? (para avisar antes de descartar) */
export const isFormDirty = (form, initial) => {
    const pick = (f) => JSON.stringify([
        f.title.trim(), f.type, f.priority, f.dueDate, f.assigneeId, f.watchers.map((w) => w.id),
        f.affectedClient, f.howAffected.trim(), f.clientName.trim(), f.needsProtocol, f.analysisProtocol.trim(),
        f.description.trim(), f.attachments.map((a) => a.path || a.id)
    ]);
    return pick(form) !== pick(initial);
};

/** Chave do corpo do formulário: muda a cada chamado, para os campos nascerem preenchidos. */
export const taskFormKey = (editingReport) => (editingReport?.id ? `edit-${editingReport.id}` : 'new');
