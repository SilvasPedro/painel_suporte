import { authorizeAiRequest, sendGuardError } from './_lib/aiGuard.js';
import { generateWithFallback } from './_lib/aiModels.js';
import { classifyAiError, emptyReplyError, errorBody, sanitizeDetail } from './_lib/aiErrors.js';
import { getAiClient, textOf } from './_lib/aiClient.js';
import {
  FORMAT_LIMITS, getFormatModels, validateFormatBody, buildFormatPrompts, cleanFormattedOutput
} from './_lib/markdownFormat.js';

/**
 * POST /api/format-markdown  { text }  ->  { markdown }
 * Qualquer pessoa logada pode usar (a abertura de chamados não é só da gestão), com limite por minuto
 * próprio e separado do chat. Usa o Claude Haiku e não altera o modelo escolhido pelo chat.
 */
export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Método não permitido. Use POST.' });
  }

  const guard = await authorizeAiRequest({
    req, env: process.env, requireStaff: false, bucket: 'fmt', perMinute: FORMAT_LIMITS.perMinute
  });
  if (!guard.ok) return sendGuardError(res, guard);

  const parsed = validateFormatBody(req.body);
  if (!parsed.ok) return res.status(parsed.status).json({ error: 'pedido-invalido', message: parsed.error });

  const { ai, failure: keyFailure } = getAiClient(process.env);
  if (!ai) {
    return res.status(503).json(errorBody({ ...keyFailure, retryable: false }));
  }

  try {
    const { system, user } = buildFormatPrompts(parsed.value.text);
    const { response } = await generateWithFallback({
      ai,
      env: process.env,
      models: getFormatModels(process.env),
      remember: false,
      onModelSkipped: (model) => console.warn(`Modelo ${model} indisponível para formatar; tentando o próximo.`),
      requestOptions: { timeout: 25000 },
      request: {
        system,
        messages: [{ role: 'user', content: user }],
        max_tokens: FORMAT_LIMITS.maxTokens
      }
    });

    const markdown = cleanFormattedOutput(textOf(response));
    if (!markdown) {
      const failure = emptyReplyError(response);
      return res.status(failure.httpStatus).json(errorBody(failure));
    }
    return res.status(200).json({ markdown });
  } catch (error) {
    const failure = classifyAiError(error);
    console.error('Erro ao formatar em Markdown (Claude):', failure.error, sanitizeDetail(error?.message, 400));
    return res.status(failure.httpStatus).json(errorBody(failure));
  }
}
