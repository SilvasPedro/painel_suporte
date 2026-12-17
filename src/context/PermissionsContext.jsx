/* eslint-disable react-refresh/only-export-components */
import React, { createContext, useContext, useState, useEffect, useMemo, useCallback } from 'react';
import { useAuth } from './AuthContext';
import {
    ROLES,
    SYSTEM_MODULES,
    DEFAULT_ROLE_PERMISSIONS,
    MANAGER_LEVEL,
    TEAM_METRICS_LEVELS,
    TEAM_METRICS_MODULES,
    resolveAccessLevel,
    subscribeRolesPermissions,
    saveRolesPermissions
} from '../services/rbac';

const PermissionsContext = createContext();

const PERMISSIONS_TIMEOUT_MS = 8000;

export const PermissionsProvider = ({ children }) => {
    const { currentUser } = useAuth();
    const [permissionsMatrix, setPermissionsMatrix] = useState(DEFAULT_ROLE_PERMISSIONS);
    // uid cujas permissões já terminaram de carregar (ou cujo carregamento desistiu por tempo).
    const [loadedUid, setLoadedUid] = useState(null);
    const uid = currentUser?.uid ?? null;
    // Sem usuário logado não há o que carregar: as rotas privadas redirecionam para o login.
    const loadingPermissions = Boolean(uid) && loadedUid !== uid;

    // Ouvinte em tempo real da matriz de permissões no Firestore.
    // Só abre depois do login: antes disso as regras negam a leitura, o listener morria em silêncio
    // e o carregamento ficava infinito até recarregar a página.
    useEffect(() => {
        if (!uid) return undefined;

        // Rede de segurança: se o Firestore não responder, segue com a matriz padrão em vez de travar.
        const timer = setTimeout(() => setLoadedUid(uid), PERMISSIONS_TIMEOUT_MS);

        const unsubscribe = subscribeRolesPermissions((data) => {
            if (data) {
                // Mescla profunda com os padrões para garantir que nenhum módulo ou propriedade de edit/view seja perdida
                const merged = {};
                Object.keys(DEFAULT_ROLE_PERMISSIONS).forEach((roleKey) => {
                    merged[roleKey] = { ...DEFAULT_ROLE_PERMISSIONS[roleKey] };
                    if (data[roleKey]) {
                        Object.keys(data[roleKey]).forEach((modKey) => {
                            merged[roleKey][modKey] = {
                                ...(DEFAULT_ROLE_PERMISSIONS[roleKey]?.[modKey] || { view: false, edit: false }),
                                ...data[roleKey][modKey]
                            };
                        });
                    }
                });
                setPermissionsMatrix(merged);
            } else {
                setPermissionsMatrix(DEFAULT_ROLE_PERMISSIONS);
            }
            clearTimeout(timer);
            setLoadedUid(uid);
        });

        return () => {
            clearTimeout(timer);
            unsubscribe();
        };
    }, [uid]);

    // Nível de acesso do usuário atual (campo accessLevel; sem ele, derivado do cargo)
    const normalizedRole = useMemo(() => {
        if (!currentUser) return 'colaborador';
        return resolveAccessLevel(currentUser);
    }, [currentUser]);

    // Qualidade visualiza tudo e nunca edita (a matriz não consegue conceder edição)
    const isReadOnlyLevel = normalizedRole === 'qualidade';

    // Só o Supervisor (id 'gestor') gerencia níveis, cadastra e inativa colaboradores
    const canManageTeam = useMemo(() => {
        if (!currentUser) return false;
        const role = String(currentUser.role || '').toLowerCase();
        const isMaster = role === 'admin' || role.includes('master');
        return isMaster || normalizedRole === MANAGER_LEVEL;
    }, [currentUser, normalizedRole]);

    // Verifica se é administrador master (acesso irrestrito)
    const isMasterAdmin = useMemo(() => {
        if (!currentUser) return false;
        const role = String(currentUser.role || '').toLowerCase();
        return role === 'admin' || role.includes('master');
    }, [currentUser]);

    // Objeto informativo da role atual
    const activeRoleInfo = useMemo(() => {
        return ROLES.find(r => r.id === normalizedRole) || ROLES.find(r => r.id === 'colaborador');
    }, [normalizedRole]);

    // Checagem se pode VISUALIZAR um módulo específico
    const canView = useCallback((moduleId) => {
        if (!moduleId) return false;
        if (isMasterAdmin) return true;
        // Rankings, Hub, Visão Geral, Auditorias, 1:1 e Gestão de Dados mostram dados de toda a equipe: só gestão e Qualidade
        if (TEAM_METRICS_MODULES.includes(moduleId) && !TEAM_METRICS_LEVELS.includes(normalizedRole)) return false;
        const rolePerms = permissionsMatrix[normalizedRole];
        if (!rolePerms || !rolePerms[moduleId]) {
            return DEFAULT_ROLE_PERMISSIONS[normalizedRole]?.[moduleId]?.view ?? false;
        }
        return Boolean(rolePerms[moduleId].view);
    }, [isMasterAdmin, permissionsMatrix, normalizedRole]);

    // Checagem se pode EDITAR/LANÇAR em um módulo específico
    const canEdit = useCallback((moduleId) => {
        if (!moduleId) return false;
        if (isMasterAdmin) return true;
        if (isReadOnlyLevel) return moduleId === 'my_profile';

        const rolePerms = permissionsMatrix[normalizedRole];
        const isGestor = normalizedRole === 'gestor';

        // Se houver configuração explícita na matriz para este cargo
        if (rolePerms && rolePerms[moduleId] && rolePerms[moduleId].edit !== undefined) {
            // Se não puder ver, não pode editar
            if (rolePerms[moduleId].view === false) return false;
            return Boolean(rolePerms[moduleId].edit);
        }

        // Se for gestor e não houver proibição explícita, permite por padrão
        if (isGestor) {
            return DEFAULT_ROLE_PERMISSIONS.gestor?.[moduleId]?.edit ?? true;
        }

        if (!rolePerms || !rolePerms[moduleId]) {
            return DEFAULT_ROLE_PERMISSIONS[normalizedRole]?.[moduleId]?.edit ?? false;
        }
        if (!rolePerms[moduleId].view) return false;
        return Boolean(rolePerms[moduleId].edit);
    }, [isMasterAdmin, isReadOnlyLevel, permissionsMatrix, normalizedRole]);

    // Checagem se tem acesso a pelo menos uma tela administrativa/operacional
    const hasAnyAdminTabAccess = useMemo(() => {
        if (isMasterAdmin || normalizedRole === 'gestor') return true;
        return SYSTEM_MODULES.some(mod => canView(mod.id));
    }, [isMasterAdmin, normalizedRole, canView]);

    // Salvar nova matriz no Firestore
    const saveMatrix = useCallback(async (newMatrix) => {
        await saveRolesPermissions(newMatrix);
        setPermissionsMatrix(newMatrix);
    }, []);

    // Restaurar padrões de uma role específica
    const resetRole = useCallback(async (roleId) => {
        if (!DEFAULT_ROLE_PERMISSIONS[roleId]) return;
        const updated = {
            ...permissionsMatrix,
            [roleId]: { ...DEFAULT_ROLE_PERMISSIONS[roleId] }
        };
        await saveRolesPermissions(updated);
        setPermissionsMatrix(updated);
    }, [permissionsMatrix]);

    return (
        <PermissionsContext.Provider
            value={{
                permissions: permissionsMatrix,
                loadingPermissions,
                normalizedRole,
                activeRoleInfo,
                isMasterAdmin,
                isReadOnlyLevel,
                canManageTeam,
                canView,
                canEdit,
                hasAnyAdminTabAccess,
                saveMatrix,
                resetRole
            }}
        >
            {children}
        </PermissionsContext.Provider>
    );
};

export const usePermissions = () => {
    const context = useContext(PermissionsContext);
    if (!context) {
        throw new Error('usePermissions deve ser usado dentro de um PermissionsProvider');
    }
    return context;
};
