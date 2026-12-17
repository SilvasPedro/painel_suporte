import { FieldValue } from 'firebase-admin/firestore';
import { processEasyAuthRequest } from './_lib/easyAuth.js';
import { getSecretsDb } from './_lib/adminDb.js';

/**
 * GET  /api/easyauth                                  -> { configured, email, updatedAt }  (nunca devolve a senha)
 * POST /api/easyauth { action: 'reveal' }             -> { password }   (cada cópia fica registrada em easyauth_log)
 * POST /api/easyauth { action: 'save', email, password } -> { ok }      (só a gestão)
 *   Cabeçalho: Authorization: Bearer <ID token do Firebase de quem está logado>
 *
 * Variáveis de ambiente (Vercel > Settings > Environment Variables):
 *   EASYAUTH_ENC_KEY          chave de 32 bytes em hexadecimal (64 caracteres). Gere com:
 *                             node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
 *   FIREBASE_SERVICE_ACCOUNT  conta de serviço do Firebase (a mesma do lembrete da Agenda)
 */
export default async function handler(req, res) {
    res.setHeader('Cache-Control', 'no-store');

    try {
        const { status, json, headers } = await processEasyAuthRequest({
            method: req.method,
            body: req.body,
            req,
            env: process.env,
            db: getSecretsDb(process.env),
            serverTimestamp: () => FieldValue.serverTimestamp()
        });
        Object.entries(headers || {}).forEach(([name, value]) => res.setHeader(name, value));
        return res.status(status).json(json);
    } catch (error) {
        console.error('[easyauth] erro inesperado:', error?.message);
        return res.status(500).json({ error: 'erro-interno', message: 'Não foi possível concluir o pedido.' });
    }
}
