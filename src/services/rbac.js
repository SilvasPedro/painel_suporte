import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db } from './firebase';
import { subscribeSharedDocument, getCachedDocument } from './dataCache';

// -------------------------------------------------------------
// NÍVEIS DE ACESSO (ROLES)
// -------------------------------------------------------------
// O nível de acesso é independente do cargo (campo `role`, texto livre, ex.: "Analista de Suporte").
// Ele fica em `collaborators/{id}.accessLevel`. Documentos sem esse campo derivam o nível do cargo
// (normalizeRole), então nada quebra antes da migração.
//
// Os ids internos são mantidos por compatibilidade com a matriz salva em
// system_settings/roles_permissions e com as regras do Firestore. O que o usuário vê é o rótulo:
//   id 'gestor'      -> Supervisor  (admin, acesso total)
//   id 'supervisor'  -> Líder       (acesso quase completo)
//   id 'apoio'       -> Apoio       (telas selecionadas, conforme a matriz)
//   id 'colaborador' -> Operacional (somente os seus dados)
//   id 'qualidade'   -> Qualidade   (visualiza todas as telas, não edita nem exclui nada)
export const ROLES = [
    {
        id: 'gestor',
        label: 'Supervisor',
        badgeColor: 'bg-red-100 text-red-700 border-red-200',
        activeBadgeColor: 'bg-red-600 text-white',
        description: 'Administrador com acesso total. Gerencia configurações, níveis de acesso, metas e visualiza todas as métricas da operação.'
    },
    {
        id: 'supervisor',
        label: 'Líder',
        badgeColor: 'bg-amber-100 text-amber-800 border-amber-200',
        activeBadgeColor: 'bg-amber-600 text-white',
        description: 'Acesso quase completo. Realiza auditorias QA, acompanha métricas, organiza escalas e aplica feedbacks. Não gerencia níveis, não cadastra nem inativa colaboradores e não acessa Configurações e Gestão de Dados.'
    },
    {
        id: 'apoio',
        label: 'Apoio',
        badgeColor: 'bg-blue-100 text-blue-800 border-blue-200',
        activeBadgeColor: 'bg-blue-600 text-white',
        description: 'Suporte à operação e monitoria de filas diárias, controle de escalas e auxílio nos lançamentos operacionais.'
    },
    {
        // O id interno 'colaborador' é mantido (a matriz de permissões já salva usa essa chave)
        id: 'colaborador',
        label: 'Operacional',
        badgeColor: 'bg-emerald-100 text-emerald-800 border-emerald-200',
        activeBadgeColor: 'bg-emerald-600 text-white',
        description: 'Analista de atendimento operacional. Acessa somente os seus próprios dados, além de escalas e organograma.'
    },
    {
        id: 'qualidade',
        label: 'Qualidade',
        badgeColor: 'bg-violet-100 text-violet-800 border-violet-200',
        activeBadgeColor: 'bg-violet-600 text-white',
        description: 'Visualiza todas as telas do sistema, mas não pode criar, editar nem excluir nada.'
    }
];

// A ordem de ROLES é usada por índice em alguns pontos (ex.: ROLES[3] = Operacional): só acrescente no fim.
export const ACCESS_LEVEL_IDS = ROLES.map(r => r.id);
export const DEFAULT_ACCESS_LEVEL = 'colaborador';

// Só o Supervisor (id 'gestor') gerencia níveis, cadastra e inativa colaboradores
export const MANAGER_LEVEL = 'gestor';

// Níveis que leem as avaliações semanais, auditorias e 1:1 de toda a equipe (firestore.rules: gestão + Qualidade).
// Os demais só leem os próprios registros.
export const TEAM_METRICS_LEVELS = ['gestor', 'supervisor', 'qualidade'];

// Telas que mostram dados individuais de toda a equipe: nunca liberadas para Apoio e Operacional,
// mesmo que a matriz de permissões marque "ver" (as regras do Firestore negariam a leitura).
export const TEAM_METRICS_MODULES = ['rankings', 'hub', 'dashboard', 'audits', 'monthly_evaluations', 'data_manager'];

// -------------------------------------------------------------
// LISTA DE MÓDULOS / TELAS DO SISTEMA
// -------------------------------------------------------------
export const SYSTEM_MODULES = [
    // Grupo: Principal
    {
        id: 'home',
        label: 'Central de Links',
        group: 'Principal',
        description: 'Tela inicial após o login, dentro de Meu Espaço: central de acesso aos sistemas e serviços usados no dia a dia do suporte, em cartões por grupo. Os links e a ordem dos grupos são cadastrados em Configurações.'
    },
    {
        id: 'my_profile',
        label: 'Meu Perfil',
        group: 'Principal',
        description: 'Tela de perfil oficial do usuário com foto via PhotoUrl do Firebase, capa ajustável, tags de conhecimento em redes, emblemas, horários e canais de contato.'
    },
    {
        id: 'my_dashboard',
        label: 'Meu Desempenho',
        group: 'Principal',
        description: 'Painel individual do colaborador com tarefas do dia, plantões, métricas e evolução de TMA pessoal.'
    },
    {
        id: 'my_history',
        label: 'Meu Histórico',
        group: 'Principal',
        description: 'Histórico individual de feedbacks recebidos, avaliações 1:1, métricas e auditorias QA.'
    },
    {
        id: 'dashboard',
        label: 'Visão Geral KPIs',
        group: 'Principal',
        description: 'Painel com indicadores consolidados, gráficos de evolução e TMA/TME geral.'
    },
    {
        id: 'hub',
        label: 'Hub da Equipe',
        group: 'Principal',
        description: 'Gestão dos colaboradores, cadastro, turnos, histórico de feedbacks e relatórios individuais.'
    },
    {
        id: 'orgchart',
        label: 'Organograma',
        group: 'Principal',
        description: 'Visualização da hierarquia da equipe, lideranças e distribuição dos analistas.'
    },

    // Grupo: Lançamentos/Análise
    {
        id: 'metrics',
        label: 'Avaliações Semanais',
        group: 'Lançamentos & Análise',
        description: 'Registro e acompanhamento semanal dos atendimentos, ligações e tempos.'
    },
    {
        id: 'monthly_evaluations',
        label: 'Análise Mensal (1:1)',
        group: 'Lançamentos & Análise',
        description: 'Avaliações mensais consolidadas e registro de reuniões 1:1 de desenvolvimento.'
    },
    {
        id: 'DailyQueueTracker',
        label: 'Demanda Diária',
        group: 'Lançamentos & Análise',
        description: 'Lançamento de volume de filas por faixa de horário e acompanhamento de picos.'
    },
    {
        id: 'reports',
        label: 'Tarefas & Relatórios',
        group: 'Lançamentos & Análise',
        description: 'Registro, despacho e interação de tarefas, chamados críticos e solicitações operacionais.'
    },
    {
        id: 'audits',
        label: 'Auditorias QA',
        group: 'Lançamentos & Análise',
        description: 'Auditorias de qualidade baseadas em checklists de conformidade e boas práticas.'
    },
    {
        id: 'third_party_audits',
        label: 'Auditoria Terceirizada',
        group: 'Lançamentos & Análise',
        description: 'Auditorias de qualidade das equipes de atendimento terceirizado (chamadas, FCR, reincidência e procedimentos).'
    },
    {
        id: 'smart_pre',
        label: 'Smart Pre',
        group: 'Lançamentos & Análise',
        description: 'Acompanhamento dos clientes do serviço Smart Pre: contatos após a instalação, problemas relatados, tratativas (remota, visita técnica ou TI), relatos e dashboard.'
    },
    {
        id: 'rankings',
        label: 'Rankings da Equipe',
        group: 'Lançamentos & Análise',
        description: 'Classificação de pontuação, gamificação e destaques de produtividade.'
    },

    // Grupo: Escalas
    {
        id: 'day_off_schedule',
        label: 'Escala de Folgas',
        group: 'Escalas',
        description: 'Programação de folgas da equipe com visão de calendário e cards.'
    },
    {
        id: 'vacation_schedule',
        label: 'Escala de Férias 2027',
        group: 'Escalas',
        description: 'Planejamento anual de férias da equipe: linha do tempo, cobertura por turno e conflitos. Edição restrita ao Gestor.'
    },
    {
        id: 'agenda',
        label: 'Agenda',
        group: 'Escalas',
        description: 'Eventos da equipe com convite por DM no Discord. A Gestão marca os eventos e os convidados confirmam ou recusam.'
    },
    {
        id: 'daily_schedule',
        label: 'Escala Diária & Plantão',
        group: 'Escalas',
        description: 'Planejamento integrado de postos operacionais diários e plantões de domingos.'
    },
    {
        id: 'schedule',
        label: 'Escala de Plantão',
        group: 'Escalas',
        description: 'Escala de plantões de domingos e feriados.'
    },

    // Grupo: Gestão & Sistema
    {
        id: 'sector_kpis',
        label: 'KPIs do Setor',
        group: 'Gestão & Sistema',
        description: 'Painel estratégico de acompanhamento de TMR, FCR e Reincidência global.'
    },
    {
        id: 'data_manager',
        label: 'Gestão de Dados',
        group: 'Gestão & Sistema',
        description: 'Módulo de importação em massa, backup e limpeza de tabelas do banco de dados.'
    },
    {
        id: 'settings',
        label: 'Configurações',
        group: 'Gestão & Sistema',
        description: 'Definição de metas globais, processos auditáveis e matriz de permissões RBAC.'
    }
];

// -------------------------------------------------------------
// PERMISSÕES PADRÃO (FALLBACK ROBUSTO)
// -------------------------------------------------------------
export const DEFAULT_ROLE_PERMISSIONS = {
    gestor: {
        home: { view: true, edit: true },
        my_profile: { view: true, edit: true },
        my_dashboard: { view: true, edit: true },
        my_history: { view: true, edit: true },
        dashboard: { view: true, edit: true },
        hub: { view: true, edit: true },
        orgchart: { view: true, edit: true },
        metrics: { view: true, edit: true },
        monthly_evaluations: { view: true, edit: true },
        DailyQueueTracker: { view: true, edit: true },
        reports: { view: true, edit: true },
        audits: { view: true, edit: true },
        third_party_audits: { view: true, edit: true },
        smart_pre: { view: true, edit: true },
        rankings: { view: true, edit: true },
        schedules_hub: { view: true, edit: true },
        day_off_schedule: { view: true, edit: true },
        daily_schedule: { view: true, edit: true },
        vacation_schedule: { view: true, edit: true },
        agenda: { view: true, edit: true },
        schedule: { view: true, edit: true },
        sector_kpis: { view: true, edit: true },
        data_manager: { view: true, edit: true },
        settings: { view: true, edit: true }
    },
    supervisor: {
        home: { view: true, edit: false },
        my_profile: { view: true, edit: true },
        my_dashboard: { view: true, edit: false },
        my_history: { view: true, edit: false },
        dashboard: { view: true, edit: false },
        hub: { view: true, edit: true },
        orgchart: { view: true, edit: true },
        metrics: { view: true, edit: true },
        monthly_evaluations: { view: true, edit: true },
        DailyQueueTracker: { view: true, edit: true },
        reports: { view: true, edit: true },
        audits: { view: true, edit: true },
        third_party_audits: { view: true, edit: true },
        smart_pre: { view: true, edit: true },
        rankings: { view: true, edit: false },
        schedules_hub: { view: true, edit: true },
        day_off_schedule: { view: true, edit: true },
        daily_schedule: { view: true, edit: true },
        vacation_schedule: { view: true, edit: false },
        agenda: { view: true, edit: false },
        schedule: { view: true, edit: true },
        sector_kpis: { view: true, edit: true },
        data_manager: { view: false, edit: false },
        settings: { view: false, edit: false }
    },
    apoio: {
        home: { view: true, edit: false },
        my_profile: { view: true, edit: true },
        my_dashboard: { view: true, edit: false },
        my_history: { view: true, edit: false },
        dashboard: { view: false, edit: false },
        hub: { view: false, edit: false },
        orgchart: { view: true, edit: false },
        metrics: { view: false, edit: false },
        monthly_evaluations: { view: false, edit: false },
        DailyQueueTracker: { view: true, edit: true },
        reports: { view: true, edit: true },
        audits: { view: false, edit: false },
        third_party_audits: { view: true, edit: true },
        smart_pre: { view: true, edit: true },
        rankings: { view: false, edit: false },
        schedules_hub: { view: true, edit: true },
        day_off_schedule: { view: true, edit: true },
        daily_schedule: { view: true, edit: false },
        vacation_schedule: { view: true, edit: false },
        agenda: { view: true, edit: false },
        schedule: { view: true, edit: false },
        sector_kpis: { view: false, edit: false },
        data_manager: { view: false, edit: false },
        settings: { view: false, edit: false }
    },
    colaborador: {
        home: { view: true, edit: false },
        my_profile: { view: true, edit: true },
        my_dashboard: { view: true, edit: false },
        my_history: { view: true, edit: false },
        dashboard: { view: false, edit: false },
        hub: { view: false, edit: false },
        orgchart: { view: true, edit: false },
        metrics: { view: false, edit: false },
        monthly_evaluations: { view: false, edit: false },
        DailyQueueTracker: { view: false, edit: false },
        reports: { view: true, edit: true },
        audits: { view: false, edit: false },
        third_party_audits: { view: false, edit: false },
        smart_pre: { view: false, edit: false },
        rankings: { view: false, edit: false },
        schedules_hub: { view: true, edit: false },
        day_off_schedule: { view: true, edit: false },
        daily_schedule: { view: true, edit: false },
        vacation_schedule: { view: true, edit: false },
        agenda: { view: true, edit: false },
        schedule: { view: true, edit: false },
        sector_kpis: { view: false, edit: false },
        data_manager: { view: false, edit: false },
        settings: { view: false, edit: false }
    }
};

// Qualidade: vê todas as telas e não edita nem exclui nada (só o próprio perfil).
DEFAULT_ROLE_PERMISSIONS.qualidade = Object.fromEntries(
    Object.keys(DEFAULT_ROLE_PERMISSIONS.gestor).map(moduleId => [
        moduleId,
        { view: true, edit: moduleId === 'my_profile' }
    ])
);

// -------------------------------------------------------------
// NORMALIZAÇÃO DE CARGOS DO USUÁRIO
// -------------------------------------------------------------
export const normalizeRole = (roleString) => {
    if (!roleString) return 'colaborador';
    const lower = String(roleString).trim().toLowerCase();

    if (lower.includes('gestor') || lower.includes('admin') || lower.includes('gerente') || lower.includes('coordenador')) {
        return 'gestor';
    }
    if (lower.includes('supervis')) {
        return 'supervisor';
    }
    if (lower.includes('apoio') || lower.includes('assistente')) {
        return 'apoio';
    }
    return 'colaborador';
};

// Nível de acesso efetivo de um colaborador (documento de `collaborators` ou currentUser).
// Usa o campo `accessLevel` quando válido; senão deriva do cargo, como era antes da migração.
export const resolveAccessLevel = (user) => {
    const explicit = user?.accessLevel;
    if (explicit && ACCESS_LEVEL_IDS.includes(explicit)) return explicit;
    return normalizeRole(user?.role);
};

// Perfil apenas leitor (nível Qualidade): tem acesso à plataforma, mas não é analista da operação.
// Não deve aparecer em avaliações, feedbacks, escalas, rankings nem em listas de seleção.
export const isViewerOnly = (user) => resolveAccessLevel(user) === 'qualidade';

// Inativo = active false ou status "Inativo" (mesma regra do AuthContext).
export const isInactiveCollaborator = (user) =>
    user?.active === false || String(user?.status || '').toLowerCase() === 'inativo';

// Quem entra nas análises de QA (lista, taxa do time e ranking): só a operação ativa.
// Ficam de fora inativos e os níveis Supervisor, Líder e Qualidade, que não são auditados.
export const isQaAnalyzed = (user) => {
    if (isInactiveCollaborator(user)) return false;
    return !['gestor', 'supervisor', 'qualidade'].includes(resolveAccessLevel(user));
};

export const getAccessLevelInfo = (user) => {
    const id = resolveAccessLevel(user);
    return ROLES.find(r => r.id === id) || ROLES.find(r => r.id === DEFAULT_ACCESS_LEVEL);
};

// Nome de exibição do cargo. Registros antigos guardam "Colaborador": aparecem como "Operacional".
// Cargos fora do padrão (ex.: NOC) são exibidos exatamente como foram cadastrados.
export const getRoleLabel = (roleString) => {
    const raw = String(roleString || '').trim();
    const lower = raw.toLowerCase();
    if (!lower || lower === 'colaborador' || lower === 'operacional') return 'Operacional';
    return raw;
};

// -------------------------------------------------------------
// SERVIÇO DE PERSISTÊNCIA NO FIRESTORE
// -------------------------------------------------------------
const ROLES_PERMISSIONS_DOC = doc(db, 'system_settings', 'roles_permissions');

export const getRolesPermissions = async () => {
    const cached = getCachedDocument('system_settings', 'roles_permissions');
    if (cached) return cached;
    try {
        const snap = await getDoc(ROLES_PERMISSIONS_DOC);
        if (snap.exists()) {
            return snap.data();
        }
    } catch (err) {
        console.warn('Erro ao carregar permissões do Firestore, usando padrões:', err);
    }
    return DEFAULT_ROLE_PERMISSIONS;
};

export const saveRolesPermissions = async (permissions) => {
    await setDoc(ROLES_PERMISSIONS_DOC, permissions, { merge: true });
};

export const subscribeRolesPermissions = (callback) => {
    return subscribeSharedDocument('system_settings', 'roles_permissions', (data) => {
        if (data) {
            callback(data);
        } else {
            callback(DEFAULT_ROLE_PERMISSIONS);
        }
    });
};
