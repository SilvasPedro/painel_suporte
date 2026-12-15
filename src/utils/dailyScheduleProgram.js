/**
 * Escala Diária (Telefonia / Huggy / Apoio) com programação de início.
 *
 * - `daily_schedules/fixed_schedule`: escala vigente.
 * - `daily_schedules/scheduled`: nova escala programada. Passa a valer às 00:00 (horário de Brasília)
 *   do dia `effectiveDate`. Quem lê a escala usa `resolveDailySchedule`, então a troca acontece
 *   sozinha, sem depender de alguém abrir a tela nem de tarefa agendada no servidor.
 *
 * Formato de `assignments`: { segunda: { telefonia: [colab], huggy: [colab], apoio: [colab] }, ... sabado }.
 */
import { parseCsv, normalizeName, addDaysIso } from './schedule5x2Cycle';
import { normalizeShift } from './shifts';

export const DAILY_SCHEDULE_COLLECTION = 'daily_schedules';
export const DAILY_FIXED_DOC = 'fixed_schedule';
export const DAILY_SCHEDULED_DOC = 'scheduled';
export const SCHEDULE_TIMEZONE = 'America/Sao_Paulo';
/** Brasília não tem horário de verão desde 2019: o início é sempre 00:00 em UTC-3. */
export const SCHEDULE_UTC_OFFSET = '-03:00';

export const DAY_KEYS = ['segunda', 'terca', 'quarta', 'quinta', 'sexta', 'sabado'];
export const ROLE_KEYS = ['telefonia', 'huggy', 'apoio'];
export const DAY_LABELS = { segunda: 'Segunda', terca: 'Terça', quarta: 'Quarta', quinta: 'Quinta', sexta: 'Sexta', sabado: 'Sábado' };
export const ROLE_LABELS = { telefonia: 'Telefonia', huggy: 'Huggy', apoio: 'Apoio' };

export const emptyDailySchedule = () => Object.fromEntries(
    DAY_KEYS.map((day) => [day, { telefonia: [], huggy: [], apoio: [] }])
);

/** Data de hoje (aaaa-mm-dd) no horário de Brasília. */
export const todayIsoSP = (now = new Date()) => new Intl.DateTimeFormat('en-CA', {
    timeZone: SCHEDULE_TIMEZONE, year: 'numeric', month: '2-digit', day: '2-digit'
}).format(now);

/** Primeira data possível para programar: amanhã (horário de Brasília). */
export const defaultProgramDate = (now = new Date()) => addDaysIso(todayIsoSP(now), 1);

/** Instante (ms) em que a escala programada começa: 00:00 de `effectiveDate` em Brasília. */
export const effectiveAtMs = (effectiveDate) => Date.parse(`${effectiveDate}T00:00:00${SCHEDULE_UTC_OFFSET}`);

export const isScheduledEffective = (scheduled, now = new Date()) =>
    Boolean(scheduled?.effectiveDate) && now.getTime() >= effectiveAtMs(scheduled.effectiveDate);

export const countAllocations = (schedule) => DAY_KEYS.reduce(
    (sum, day) => sum + ROLE_KEYS.reduce((s, role) => s + (schedule?.[day]?.[role]?.length || 0), 0), 0
);

export const hasAllocations = (schedule) => countAllocations(schedule) > 0;

/**
 * Qual escala vale agora.
 * Devolve { assignments, source, pending, promoted }:
 * - source: 'fixed' (vigente) ou 'scheduled' (a programada já começou);
 * - pending: a escala programada que ainda não começou (ou null);
 * - promoted: true quando a programada já vale e o documento `fixed_schedule` está desatualizado.
 */
export const resolveDailySchedule = ({ fixed, scheduled, now = new Date() }) => {
    const fixedAssignments = fixed?.assignments || {};
    const scheduledAssignments = scheduled?.assignments;
    const hasScheduled = Boolean(scheduled?.effectiveDate) && scheduledAssignments && typeof scheduledAssignments === 'object';
    if (hasScheduled && isScheduledEffective(scheduled, now)) {
        return { assignments: scheduledAssignments, source: 'scheduled', pending: null, promoted: true };
    }
    return { assignments: fixedAssignments, source: 'fixed', pending: hasScheduled ? scheduled : null, promoted: false };
};

/** Dia da semana (id usado nas escalas) de uma data aaaa-mm-dd, ou null para domingo. */
export const dayKeyOfIso = (iso) => {
    const [y, m, d] = String(iso).split('-').map(Number);
    const idx = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
    return idx === 0 ? null : DAY_KEYS[idx - 1];
};

/** Posto (Telefonia, Huggy ou Apoio) de uma pessoa em um dia, ou null. `ids` aceita vários identificadores. */
export const findRoleOfPerson = (schedule, dayKey, ids) => {
    const wanted = (Array.isArray(ids) ? ids : [ids]).filter(Boolean);
    const day = schedule?.[dayKey];
    if (!day || wanted.length === 0) return null;
    for (const role of ROLE_KEYS) {
        if ((day[role] || []).some((c) => wanted.includes(c.id))) return role;
    }
    return null;
};

/** "faltam 9h 30min", "faltam 2 dias e 4h", "menos de 1 minuto". */
export const formatCountdown = (ms) => {
    if (ms <= 0) return 'já começou';
    const totalMin = Math.floor(ms / 60000);
    if (totalMin < 1) return 'menos de 1 minuto';
    const days = Math.floor(totalMin / 1440);
    const hours = Math.floor((totalMin % 1440) / 60);
    const minutes = totalMin % 60;
    if (days > 0) return `${days} ${days === 1 ? 'dia' : 'dias'}${hours ? ` e ${hours}h` : ''}`;
    if (hours > 0) return `${hours}h${minutes ? ` ${String(minutes).padStart(2, '0')}min` : ''}`;
    return `${minutes}min`;
};

/** Reduz cada colaborador alocado ao essencial (sem foto), para não passar de 1 MB por documento. */
const slimColab = (c) => ({ id: c.id, name: c.name, shift: normalizeShift(c.shift), role: c.role || 'Colaborador' });

export const slimAssignments = (assignments) => {
    const walk = (value) => {
        if (Array.isArray(value)) return value.map(slimColab);
        if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, walk(v)]));
        return value;
    };
    return walk(assignments || {});
};

const DAY_ALIASES = {
    segunda: 'segunda', seg: 'segunda', segundafeira: 'segunda',
    terca: 'terca', ter: 'terca', tercafeira: 'terca',
    quarta: 'quarta', qua: 'quarta', quartafeira: 'quarta',
    quinta: 'quinta', qui: 'quinta', quintafeira: 'quinta',
    sexta: 'sexta', sex: 'sexta', sextafeira: 'sexta',
    sabado: 'sabado', sab: 'sabado'
};

const ROLE_ALIASES = {
    telefonia: 'telefonia', telefone: 'telefonia', voz: 'telefonia', tel: 'telefonia',
    huggy: 'huggy', chat: 'huggy', huggychat: 'huggy',
    apoio: 'apoio', suporte: 'apoio', apoiooperacional: 'apoio'
};

const compact = (s) => normalizeName(s).replace(/[^a-z0-9]/g, '');

/**
 * Acha o colaborador pelo nome: igual (sem acento/caixa) primeiro; depois um nome contido no outro ou
 * com todas as palavras do mais curto dentro do mais longo, só se houver um único candidato.
 */
export const findCollaboratorByName = (rawName, collaborators) => {
    const target = normalizeName(rawName);
    if (!target) return { colab: null, fuzzy: false };
    const exact = collaborators.filter((c) => normalizeName(c.name) === target);
    if (exact.length === 1) return { colab: exact[0], fuzzy: false };
    const tokens = new Set(target.split(' '));
    const near = collaborators.filter((c) => {
        const name = normalizeName(c.name);
        if (!name) return false;
        if (name.includes(target) || target.includes(name)) return true;
        const other = new Set(name.split(' '));
        const [small, big] = tokens.size <= other.size ? [tokens, other] : [other, tokens];
        return small.size >= 2 && [...small].every((t) => big.has(t));
    });
    return near.length === 1 ? { colab: near[0], fuzzy: true } : { colab: null, fuzzy: false };
};

/**
 * Lê o CSV da escala diária.
 * Formatos aceitos: colunas Dia;Canal;Colaborador;Turno (uma alocação por linha) ou uma linha por
 * colaborador com uma coluna por dia (Segunda ... Sábado) trazendo o canal.
 * Devolve { schedule, total, unmatched, fuzzy, duplicates, errors }:
 * - unmatched: nomes do arquivo sem colaborador ativo correspondente (ficam de fora da escala);
 * - fuzzy: nomes ligados por semelhança ({ csv, system }), para conferência;
 * - duplicates: pessoa repetida no mesmo dia (vale a primeira).
 */
export const parseDailyScheduleCsv = (text, collaborators = []) => {
    const result = { schedule: emptyDailySchedule(), total: 0, unmatched: [], fuzzy: [], duplicates: [], errors: [] };
    const table = parseCsv(text);
    if (table.length < 2) { result.errors.push('O arquivo está vazio ou sem alocações.'); return result; }

    const headers = table[0].map((h) => compact(h));
    const find = (...needles) => headers.findIndex((h) => needles.some((n) => h.includes(n)));
    const colabIdx = find('colaborador', 'nome', 'operador');
    const unmatched = new Map();
    const fuzzy = new Map();

    const place = (rawName, dayKey, roleKey, rawShift) => {
        const name = String(rawName || '').trim();
        if (!name) return;
        const { colab, fuzzy: isFuzzy } = findCollaboratorByName(name, collaborators);
        if (!colab) {
            const key = normalizeName(name);
            const entry = unmatched.get(key) || { name, count: 0 };
            entry.count += 1;
            unmatched.set(key, entry);
            return;
        }
        if (isFuzzy) fuzzy.set(normalizeName(name), { csv: name, system: colab.name });
        const day = result.schedule[dayKey];
        if (ROLE_KEYS.some((r) => day[r].some((c) => c.id === colab.id))) {
            result.duplicates.push(`${colab.name} (${DAY_LABELS[dayKey]})`);
            return;
        }
        day[roleKey].push({ id: colab.id, name: colab.name, shift: normalizeShift(colab.shift || rawShift), role: colab.role || 'Colaborador' });
        result.total += 1;
    };

    const diaIdx = find('dia');
    const canalIdx = find('canal', 'posto', 'funcao');
    if (diaIdx >= 0 && canalIdx >= 0 && colabIdx >= 0) {
        const turnoIdx = find('turno', 'horario');
        table.slice(1).forEach((cells) => {
            const dayKey = DAY_ALIASES[compact(cells[diaIdx])];
            const roleKey = ROLE_ALIASES[compact(cells[canalIdx])];
            if (!dayKey || !roleKey) return;
            place(cells[colabIdx], dayKey, roleKey, turnoIdx >= 0 ? cells[turnoIdx] : '');
        });
    } else if (colabIdx >= 0) {
        const dayCols = {};
        headers.forEach((h, idx) => { if (DAY_ALIASES[h]) dayCols[DAY_ALIASES[h]] = idx; });
        if (Object.keys(dayCols).length === 0) {
            result.errors.push('Colunas não reconhecidas. Use Dia;Canal;Colaborador;Turno.');
            return result;
        }
        table.slice(1).forEach((cells) => {
            Object.entries(dayCols).forEach(([dayKey, idx]) => {
                const roleKey = ROLE_ALIASES[compact(cells[idx])];
                if (roleKey) place(cells[colabIdx], dayKey, roleKey, '');
            });
        });
    } else {
        result.errors.push('Colunas não reconhecidas. Use Dia;Canal;Colaborador;Turno.');
        return result;
    }

    result.unmatched = [...unmatched.values()];
    result.fuzzy = [...fuzzy.values()];
    if (result.total === 0 && result.unmatched.length === 0) result.errors.push('Nenhuma alocação válida encontrada no arquivo.');
    return result;
};

/** CSV da escala (Dia;Canal;Colaborador;Turno, com BOM). */
export const buildDailyCsv = (schedule) => {
    const rows = ['Dia;Canal;Colaborador;Turno'];
    DAY_KEYS.forEach((day) => ROLE_KEYS.forEach((role) => {
        (schedule?.[day]?.[role] || []).forEach((c) => {
            rows.push(`"${DAY_LABELS[day]}";"${ROLE_LABELS[role]}";"${c.name || 'Operador'}";"${normalizeShift(c.shift)}"`);
        });
    }));
    return `${String.fromCharCode(0xFEFF)}${rows.join('\r\n')}`;
};

/**
 * Compara duas escalas por pessoa e dia.
 * Devolve { people, changes, added, removed }: `people` = pessoas com alguma mudança;
 * `changes` = [{ id, name, days: [{ day, from, to }] }] (from/to = posto ou null quando folga/sem escala).
 */
export const diffDailySchedules = (from, to) => {
    const names = new Map();
    const byPerson = (schedule) => {
        const map = new Map();
        DAY_KEYS.forEach((day) => ROLE_KEYS.forEach((role) => (schedule?.[day]?.[role] || []).forEach((c) => {
            names.set(c.id, c.name);
            if (!map.has(c.id)) map.set(c.id, {});
            map.get(c.id)[day] = role;
        })));
        return map;
    };
    const a = byPerson(from);
    const b = byPerson(to);
    const changes = [];
    new Set([...a.keys(), ...b.keys()]).forEach((id) => {
        const days = [];
        DAY_KEYS.forEach((day) => {
            const before = a.get(id)?.[day] || null;
            const after = b.get(id)?.[day] || null;
            if (before !== after) days.push({ day, from: before, to: after });
        });
        if (days.length) changes.push({ id, name: names.get(id), days });
    });
    changes.sort((x, y) => String(x.name).localeCompare(String(y.name), 'pt-BR'));
    return {
        people: changes.length,
        changes,
        added: [...b.keys()].filter((id) => !a.has(id)).length,
        removed: [...a.keys()].filter((id) => !b.has(id)).length
    };
};
