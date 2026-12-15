/**
 * Turnos oficiais da operação (a partir de 16/12/2026): Abertura, Intermediário e Encerramento.
 * Fonte: planilha "Organização Suporte Técnico" (aba Escala Diária 5x2).
 *
 * Os cadastros antigos ainda guardam Manhã I, Manhã II, Tarde ou Noturno. `normalizeShift` traduz esses
 * valores na leitura, então nenhuma tela depende de o banco já ter sido atualizado.
 */

export const SHIFTS = [
    {
        id: 'Abertura',
        label: 'Abertura',
        start: '08:00',
        end: '16:12',
        hours: '08:00 às 16:12',
        badge: 'bg-amber-50 text-amber-800 border-amber-200',
        chip: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20 font-bold',
        color: 'text-amber-500 bg-amber-500/10 border-amber-500/20',
        dot: 'bg-amber-500',
        activeClass: 'border-amber-500 bg-amber-50/70 text-amber-950 ring-2 ring-amber-400'
    },
    {
        id: 'Intermediário',
        label: 'Intermediário',
        start: '09:00',
        end: '17:12',
        hours: '09:00 às 17:12',
        badge: 'bg-sky-50 text-sky-800 border-sky-200',
        chip: 'bg-sky-500/10 text-sky-600 dark:text-sky-400 border-sky-500/20 font-bold',
        color: 'text-sky-500 bg-sky-500/10 border-sky-500/20',
        dot: 'bg-sky-500',
        activeClass: 'border-sky-500 bg-sky-50/70 text-sky-950 ring-2 ring-sky-400'
    },
    {
        id: 'Encerramento',
        label: 'Encerramento',
        start: '11:48',
        end: '20:00',
        hours: '11:48 às 20:00',
        badge: 'bg-indigo-50 text-indigo-800 border-indigo-200',
        chip: 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-500/20 font-bold',
        color: 'text-indigo-500 bg-indigo-500/10 border-indigo-500/20',
        dot: 'bg-indigo-500',
        activeClass: 'border-indigo-600 bg-indigo-50/70 text-indigo-950 ring-2 ring-indigo-400'
    }
];

export const SHIFT_IDS = SHIFTS.map((s) => s.id);
export const SHIFTS_MAP = Object.fromEntries(SHIFTS.map((s) => [s.id, s]));
export const DEFAULT_SHIFT = 'Abertura';

const plain = (v) => String(v ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();

/**
 * Turno oficial a partir de qualquer valor gravado.
 * Antigos: Manhã / Manhã I -> Abertura; Manhã II e Tarde (I/II) -> Intermediário; Noturno / Noite -> Encerramento.
 * Vazio devolve `fallback`; um valor desconhecido (ex.: "Madrugada") volta como está.
 */
export const normalizeShift = (raw, fallback = DEFAULT_SHIFT) => {
    const s = plain(raw);
    if (!s) return fallback;
    if (/^encerr|noturn|^noit/.test(s)) return 'Encerramento';
    if (/^interm|^manh[a]?\s*(ii|2)\b|^tard/.test(s)) return 'Intermediário';
    if (/^abert|^manh[a]?(\s*(i|1))?$/.test(s)) return 'Abertura';
    return String(raw).trim();
};

/** Turno oficial de um colaborador ({ shift } ou { turno }). */
export const shiftOf = (person, fallback = DEFAULT_SHIFT) => normalizeShift(person?.shift ?? person?.turno, fallback);

/** O valor gravado corresponde a este turno oficial? */
export const isShift = (raw, id) => normalizeShift(raw, '') === id;

/** Configuração visual do turno (ou undefined para turnos desconhecidos). */
export const shiftConfig = (raw) => SHIFTS_MAP[normalizeShift(raw)];

/** "08:00–16:12" (ou "08:00 às 16:12") -> turno oficial pela hora de entrada; null se não for um dos três. */
export const shiftFromHours = (hours) => {
    const start = /(\d{1,2}):(\d{2})/.exec(String(hours || ''));
    if (!start) return null;
    const hhmm = `${start[1].padStart(2, '0')}:${start[2]}`;
    return SHIFTS.find((s) => s.start === hhmm)?.id || null;
};
