import { auth } from './firebase';

/**
 * Credencial compartilhada do EasyAuth. A senha NÃO fica mais no Firestore: o navegador só fala com /api/easyauth,
 * que confere login e perfil da equipe, devolve a senha só no momento de copiar e registra quem copiou.
 */

const request = async (method, body) => {
    const user = auth.currentUser;
    if (!user) throw Object.assign(new Error('Entre no sistema para ver as credenciais.'), { status: 401 });
    const idToken = await user.getIdToken();
    const res = await fetch('/api/easyauth', {
        method,
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${idToken}` },
        body: body ? JSON.stringify(body) : undefined
    });
    let data = null;
    try { data = await res.json(); } catch { data = null; }
    if (!res.ok) {
        throw Object.assign(new Error(data?.message || 'Não foi possível concluir o pedido.'), { status: res.status, code: data?.error });
    }
    return data;
};

/** @returns {Promise<{ configured: boolean, email: string }>} nunca inclui a senha */
export const getEasyAuthInfo = () => request('GET');

/** @returns {Promise<string>} a senha, só para copiar (cada chamada fica registrada no servidor) */
export const revealEasyAuthPassword = async () => (await request('POST', { action: 'reveal' })).password;

export const saveEasyAuthCredentials = ({ email, password }) => request('POST', { action: 'save', email, password });
