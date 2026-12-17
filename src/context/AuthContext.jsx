/* eslint-disable react-refresh/only-export-components */
import React, { createContext, useContext, useState, useEffect } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { getDoc, doc, onSnapshot } from 'firebase/firestore';
import { auth, db } from '../services/firebase';
import { resolveAccessLevel } from '../services/rbac';
import { clearAllDrafts, pruneExpiredDrafts } from '../utils/draftStorage';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
    const [currentUser, setCurrentUser] = useState(null);
    const [userRole, setUserRole] = useState(null); 
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        let unsubscribeDoc = null;

        const unsubscribeAuth = onAuthStateChanged(auth, async (user) => {
            if (unsubscribeDoc) {
                unsubscribeDoc();
                unsubscribeDoc = null;
            }

            if (user) {
                // Rascunhos de formulário vencidos saem do navegador ao entrar
                pruneExpiredDrafts();
                try {
                    // O cadastro fica em collaborators/{uid} (registerCollaborator grava assim) e é por esse
                    // documento que as regras do Firestore reconhecem um membro. Quem não tem cadastro só pode
                    // ler o próprio documento, então a busca é sempre pelo uid.
                    const byUid = await getDoc(doc(db, "collaborators", user.uid));
                    const colabDoc = byUid.exists() ? byUid : null;

                    if (colabDoc) {
                        const applyColabData = (data, docId) => {
                            // Nível de acesso (accessLevel; sem ele, derivado do cargo). Qualquer nível diferente de Operacional é equipe.
                            const hasAdminAccess = resolveAccessLevel(data) !== 'colaborador';
                            
                            setUserRole(hasAdminAccess ? 'admin' : 'colab');

                            // Usuário é inativo se active for explicitamente false ou status for 'Inativo'
                            const isInactive = data.active === false || String(data.status || '').toLowerCase() === 'inativo';

                            setCurrentUser({ 
                                ...user, 
                                firestoreId: docId, 
                                ...data,
                                active: data.active !== false && String(data.status || '').toLowerCase() !== 'inativo',
                                isInactive,
                                accessIssue: isInactive ? 'inactive' : null,
                                role: data.role || (hasAdminAccess ? 'Gestor' : 'Operacional') 
                            });
                        };

                        applyColabData(colabDoc.data(), colabDoc.id);

                        // Escuta alterações em tempo real no documento do colaborador (ex: se o admin desativar o usuário enquanto ele estiver logado)
                        unsubscribeDoc = onSnapshot(doc(db, "collaborators", colabDoc.id), (snap) => {
                            if (snap.exists()) {
                                applyColabData(snap.data(), snap.id);
                            }
                        });
                    } else {
                        // Conta que existe no Firebase Auth mas não tem cadastro de colaborador:
                        // não recebe nível nenhum (antes caía como Gestor) e fica bloqueada na tela de aviso.
                        setUserRole('colab');
                        setCurrentUser({ 
                            ...user, 
                            firestoreId: user.uid, 
                            role: 'Sem cadastro', 
                            accessLevel: 'colaborador',
                            active: false, 
                            isInactive: true,
                            accessIssue: 'unregistered'
                        });
                    }
                } catch (error) {
                    console.error("Erro ao buscar perfil:", error);
                    // Sem confirmar o cadastro não libera o painel: mostra a tela de aviso com opção de tentar de novo
                    setUserRole('colab');
                    setCurrentUser({
                        ...user,
                        role: 'Sem cadastro',
                        accessLevel: 'colaborador',
                        active: false,
                        isInactive: true,
                        accessIssue: 'error'
                    });
                }
            } else {
                // Ninguém logado: rascunhos de formulário não ficam para a próxima pessoa que usar este navegador
                clearAllDrafts();
                setCurrentUser(null);
                setUserRole(null);
            }
            setLoading(false);
        });

        return () => {
            if (unsubscribeDoc) unsubscribeDoc();
            unsubscribeAuth();
        };
    }, []);

    const isInactive = Boolean(currentUser?.isInactive);
    // Motivo do bloqueio: 'inactive' (desativado), 'unregistered' (sem cadastro) ou 'error' (falha ao verificar)
    const accessIssue = currentUser?.accessIssue || (isInactive ? 'inactive' : null);

    return (
        <AuthContext.Provider value={{ currentUser, userRole, isInactive, accessIssue, loading }}>
            {children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => useContext(AuthContext);
