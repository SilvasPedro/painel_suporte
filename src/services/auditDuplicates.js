import { collection, getDocs, limit, query, where } from 'firebase/firestore';
import { db } from './firebase';
import { normalizeProtocol } from '../utils/auditProtocol';

/**
 * Procura no servidor outra auditoria com o mesmo protocolo (1 consulta, só os documentos que casam).
 *
 * A checagem pela lista carregada na tela só enxerga as auditorias que a tela baixou; esta confirma no banco sem
 * depender disso, então continua correta mesmo que a lista passe a ser limitada ou por período.
 * O Firestore compara texto exato: tenta as grafias mais comuns ("984321", "#984321", como digitado e em
 * maiúsculas) e confere o resultado com a mesma normalização usada na tela.
 * Falha de rede ou permissão devolve null: a checagem local continua valendo e o salvamento não é bloqueado.
 */
export const findRemoteDuplicateAudit = async (protocol, ignoreId = null) => {
    const key = normalizeProtocol(protocol);
    if (!key) return null;
    const variants = [...new Set([String(protocol).trim(), key, `#${key}`, key.toUpperCase(), `#${key.toUpperCase()}`])];
    try {
        const snap = await getDocs(query(collection(db, 'qa_audits'), where('protocol', 'in', variants), limit(5)));
        const hit = snap.docs.find((d) => d.id !== ignoreId && normalizeProtocol(d.data().protocol) === key);
        return hit ? { id: hit.id, ...hit.data() } : null;
    } catch (err) {
        console.warn('Não foi possível conferir o protocolo no servidor:', err);
        return null;
    }
};
