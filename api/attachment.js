import { verifyFirebaseToken, DEFAULT_PROJECT_ID } from './_lib/dm.js';
import { checkRateLimit } from './_lib/aiGuard.js';
import {
  ATTACHMENT_PER_MINUTE, getSupabaseConfig, validateAttachmentRequest, createSignedUpload, removeObject
} from './_lib/attachmentStorage.js';

/**
 * POST /api/attachment
 *   { action: 'sign', path, type, size }  ->  { uploadUrl, publicUrl }
 *   { action: 'delete', path }            ->  { ok: true }
 * Qualquer pessoa logada, só na própria pasta (report-attachments/{uid}/...). Veja api/_lib/attachmentStorage.js.
 */
export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Método não permitido. Use POST.' });
  }

  const header = String(req.headers?.authorization || '');
  const idToken = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
  const projectId = process.env.FIREBASE_PROJECT_ID || process.env.VITE_FIREBASE_PROJECT_ID || DEFAULT_PROJECT_ID;

  let user;
  try {
    user = await verifyFirebaseToken(idToken, { projectId });
  } catch {
    return res.status(401).json({ error: 'nao-autenticado', message: 'Entre no sistema para anexar arquivos.' });
  }

  const limit = checkRateLimit(`att:${user.uid}`, Date.now(), ATTACHMENT_PER_MINUTE);
  if (!limit.allowed) {
    res.setHeader('Retry-After', String(limit.retryAfter));
    return res.status(429).json({ error: 'muitas-chamadas', message: `Muitos envios seguidos. Tente de novo em ${limit.retryAfter}s.` });
  }

  const parsed = validateAttachmentRequest(req.body, user.uid);
  if (!parsed.ok) return res.status(parsed.status).json({ error: 'pedido-invalido', message: parsed.message });

  const config = getSupabaseConfig(process.env);
  if (!config) {
    return res.status(503).json({
      error: 'storage-nao-configurado',
      message: 'O armazenamento de anexos não está configurado (SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY na Vercel).'
    });
  }

  try {
    if (parsed.action === 'delete') {
      await removeObject(config, parsed.path);
      return res.status(200).json({ ok: true });
    }
    const signed = await createSignedUpload(config, parsed.path);
    return res.status(200).json(signed);
  } catch (error) {
    console.error('Erro nos anexos (Supabase):', error?.message);
    return res.status(502).json({ error: 'storage-falhou', message: 'Não foi possível falar com o armazenamento. Tente de novo.' });
  }
}
