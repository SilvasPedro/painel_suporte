/**
 * Ciclo da Escala 5x2 em 11 semanas (16/12/2026 a 28/02/2027), com um status por colaborador e por dia.
 * A 1ª semana é parcial (qua 16 a dom 20/12, 5 dias); as outras 10 vão de segunda a domingo
 * (21/12, 28/12, ...), então o ciclo tem 5 + 10 x 7 = 75 dias.
 *
 * Códigos de dia: T = Trabalha, F = Folga, H = Feriado.
 * O documento é gravado em `schedule_5x2/cycle`, com cada colaborador guardando a matriz como texto ("TFFTT...").
 */

export const SCHEDULE_5X2_CYCLE_DOC = 'cycle';
export const CYCLE_START = '2026-12-16';
export const CYCLE_END = '2027-02-28';
export const CYCLE_WEEKS = 11;
export const CYCLE_DAYS = 75;

export const DAY_CODES = { T: 'Trabalha', F: 'Folga', H: 'Feriado' };

const STATUS_TO_CODE = {
    trabalha: 'T', trabalho: 'T', t: 'T',
    folga: 'F', f: 'F',
    feriado: 'H', h: 'H'
};

const DATE_BR = /^(\d{2})\/(\d{2})\/(\d{4})$/;

/** Texto sem acento, minúsculo e com espaços simples, para comparar nomes. */
export const normalizeName = (name) => String(name || '')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase().replace(/\s+/g, ' ').trim();

const toIso = (y, m, d) => `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;

/** 'dd/mm/aaaa' -> 'aaaa-mm-dd' (ou null). */
export const brToIso = (value) => {
    const m = DATE_BR.exec(String(value || '').trim());
    if (!m) return null;
    const [, d, mo, y] = m;
    const date = new Date(Date.UTC(+y, +mo - 1, +d));
    if (date.getUTCMonth() !== +mo - 1 || date.getUTCDate() !== +d) return null;
    return toIso(y, mo, d);
};

export const isoToBr = (iso) => {
    const [y, m, d] = String(iso || '').split('-');
    return y && m && d ? `${d}/${m}/${y}` : '';
};

export const addDaysIso = (iso, days) => {
    const [y, m, d] = iso.split('-').map(Number);
    const date = new Date(Date.UTC(y, m - 1, d + days));
    return toIso(date.getUTCFullYear(), date.getUTCMonth() + 1, date.getUTCDate());
};

/** 0 = domingo ... 6 = sábado. */
export const weekdayOfIso = (iso) => {
    const [y, m, d] = iso.split('-').map(Number);
    return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
};

/** Datas consecutivas do ciclo (padrão: 75 dias a partir de 16/12/2026). */
export const buildCycleDates = (start = CYCLE_START, days = CYCLE_DAYS) =>
    Array.from({ length: days }, (_, i) => addDaysIso(start, i));

/** Agrupa as datas em semanas (segunda a domingo; a primeira pode ser parcial). */
export const groupWeeks = (dates) => {
    const weeks = [];
    dates.forEach((iso, index) => {
        const last = weeks[weeks.length - 1];
        if (!last || weekdayOfIso(iso) === 1) weeks.push({ number: weeks.length + 1, dates: [iso], from: index });
        else last.dates.push(iso);
    });
    return weeks.map((w) => ({
        ...w,
        label: `Semana ${w.number} · ${isoToBr(w.dates[0]).slice(0, 5)} a ${isoToBr(w.dates[w.dates.length - 1]).slice(0, 5)}`
    }));
};

/** Semanas mostradas nas telas: só a 1, 2 e 3 (o rodízio da equipe). As seguintes continuam gravadas, mas ficam ocultas. */
export const VISIBLE_WEEKS = 3;

/** Quantos dias do ciclo cobrem as semanas visíveis (ex.: 19 dias = qua 16/12 a dom 03/01). */
export const visibleDayCount = (dates, weeks = VISIBLE_WEEKS) => {
    const list = groupWeeks(dates).slice(0, weeks);
    const last = list[list.length - 1];
    return last ? last.from + last.dates.length : 0;
};

/** Número (1 a 11) da semana do ciclo a que a data pertence, ou 0 fora do ciclo. */
export const cycleWeekOf = (iso, dates = buildCycleDates()) => {
    const idx = dates.indexOf(iso);
    if (idx < 0) return 0;
    return groupWeeks(dates).find((w) => idx >= w.from && idx < w.from + w.dates.length)?.number || 0;
};

/** Lê CSV (separador ; ou ,, aspas duplas, BOM) e devolve as linhas como matriz de textos. */
export const parseCsv = (text) => {
    const src = String(text || '').replace(/^\uFEFF/, '');
    const firstLine = src.split(/\r?\n/, 1)[0] || '';
    const delimiter = (firstLine.match(/;/g) || []).length >= (firstLine.match(/,/g) || []).length ? ';' : ',';
    const rows = [];
    let row = [];
    let cell = '';
    let quoted = false;
    for (let i = 0; i < src.length; i += 1) {
        const ch = src[i];
        if (quoted) {
            if (ch === '"') {
                if (src[i + 1] === '"') { cell += '"'; i += 1; } else quoted = false;
            } else cell += ch;
        } else if (ch === '"') quoted = true;
        else if (ch === delimiter) { row.push(cell); cell = ''; }
        else if (ch === '\n' || ch === '\r') {
            if (ch === '\r' && src[i + 1] === '\n') i += 1;
            row.push(cell); cell = '';
            rows.push(row); row = [];
        } else cell += ch;
    }
    if (cell !== '' || row.length) { row.push(cell); rows.push(row); }
    return rows.filter((r) => r.some((c) => String(c).trim() !== ''));
};

const FIELD_ALIASES = {
    name: ['colaborador', 'nome'],
    role: ['funcao'],
    shift: ['turno'],
    hours: ['horario'],
    group: ['grupo dom.', 'grupo dom', 'grupo domingo', 'grupo'],
    lunch: ['almoco'],
    note: ['observacao']
};

/** Rodízio de 3 semanas: Semana 1, 2 e 3 se repetem em sequência. A Semana 1 é a de segunda 14/12/2026 (a 16/12 cai na quarta). */
export const ROTATION_WEEKS = 3;
export const ROTATION_ANCHOR = '2026-12-14';
/** Última data da escala antiga (Escala de Folgas): daqui para trás nada é alterado. */
export const LEGACY_LAST_DAY = '2026-12-15';

const WEEKDAY_ABBR = { seg: 1, ter: 2, qua: 3, qui: 4, sex: 5, sab: 6, dom: 0 };
const ROTATION_DAY_ORDER = [1, 2, 3, 4, 5, 6, 0];
const ROTATION_DAY_LABELS = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'];

const daysBetween = (fromIso, toIso) => Math.round((Date.parse(`${toIso}T00:00:00Z`) - Date.parse(`${fromIso}T00:00:00Z`)) / 86400000);

/** Posição (0 a 20) de uma data dentro do padrão de 3 semanas. */
export const rotationIndexOf = (iso, anchor = ROTATION_ANCHOR) => {
    const diff = daysBetween(anchor, iso);
    const week = ((Math.floor(diff / 7) % ROTATION_WEEKS) + ROTATION_WEEKS) % ROTATION_WEEKS;
    return week * 7 + ROTATION_DAY_ORDER.indexOf(weekdayOfIso(iso));
};

/**
 * Semana do rodízio em que uma data cai: 1, 2 ou 3 (volta à 1 a cada 3 semanas, sempre de segunda a domingo).
 * Devolve { number, from, to, restartsOn }: `restartsOn` é a segunda em que o rodízio volta à Semana 1.
 * Antes da âncora (14/12/2026) devolve null.
 */
export const rotationWeekOf = (iso, anchor = ROTATION_ANCHOR) => {
    if (!iso || iso < anchor) return null;
    const monday = addDaysIso(iso, -((weekdayOfIso(iso) + 6) % 7));
    const number = (Math.floor(daysBetween(anchor, monday) / 7) % ROTATION_WEEKS) + 1;
    return {
        number,
        from: monday,
        to: addDaysIso(monday, 6),
        restartsOn: addDaysIso(monday, (ROTATION_WEEKS - number + 1) * 7)
    };
};

/** Repete o padrão de 21 letras (T/F) pelas datas do ciclo e devolve a matriz "TFFTT...". */
export const expandRotation = (pattern, dates, anchor = ROTATION_ANCHOR) =>
    dates.map((iso) => pattern[rotationIndexOf(iso, anchor)] || '?').join('');

/** Colunas "Semana N Dia" do cabeçalho: { cols: { 'N-weekday': col }, found, missing: ['Semana 1 Seg', ...] }. */
const findRotationColumns = (header) => {
    const cols = {};
    header.forEach((h, col) => {
        const m = /^semana\s*([123])\D*?(seg|ter|qua|qui|sex|sab|dom)/.exec(normalizeName(h));
        if (m) cols[`${m[1]}-${WEEKDAY_ABBR[m[2]]}`] = col;
    });
    const missing = [];
    for (let w = 1; w <= ROTATION_WEEKS; w += 1) {
        ROTATION_DAY_ORDER.forEach((d, i) => { if (cols[`${w}-${d}`] === undefined) missing.push(`Semana ${w} ${ROTATION_DAY_LABELS[i]}`); });
    }
    return { cols, found: Object.keys(cols).length, missing };
};

const BOM = String.fromCharCode(0xFEFF);
const ROTATION_STATUS = { trabalha: 'T', trabalho: 'T', t: 'T', folga: 'F', f: 'F' };

/** CSV em rodízio: uma linha por colaborador, 21 colunas (Semana 1/2/3 x Seg a Dom) com Trabalha/Folga. */
const parseRotationTable = (table, header) => {
    const errors = [];
    const { cols, missing } = findRotationColumns(header);
    if (missing.length) errors.push(`Faltam colunas no cabeçalho: ${missing.slice(0, 5).join(', ')}${missing.length > 5 ? '...' : ''}.`);
    const fieldCol = {};
    Object.entries(FIELD_ALIASES).forEach(([field, aliases]) => {
        const col = header.findIndex((h) => aliases.includes(normalizeName(h)));
        if (col >= 0) fieldCol[field] = col;
    });
    if (fieldCol.name === undefined) errors.push('Coluna "Colaborador" não encontrada.');
    const dates = buildCycleDates();
    const rows = [];
    if (errors.length === 0) {
        table.slice(1).forEach((cells, line) => {
            const name = String(cells[fieldCol.name] ?? '').trim();
            if (!name) return;
            let pattern = '';
            for (let w = 1; w <= ROTATION_WEEKS; w += 1) {
                ROTATION_DAY_ORDER.forEach((d, i) => {
                    const raw = cells[cols[`${w}-${d}`]];
                    const code = ROTATION_STATUS[normalizeName(raw)];
                    if (!code) errors.push(`${name}: valor inválido em Semana ${w} ${ROTATION_DAY_LABELS[i]} ("${raw ?? ''}", linha ${line + 2}). Use Trabalha ou Folga.`);
                    pattern += code || '?';
                });
            }
            const pick = (f) => (fieldCol[f] === undefined ? '' : String(cells[fieldCol[f]] ?? '').trim());
            rows.push({
                name, role: pick('role'), shift: pick('shift'), hours: pick('hours'),
                group: pick('group'), lunch: pick('lunch'), note: pick('note'),
                pattern, days: expandRotation(pattern, dates)
            });
        });
        if (rows.length === 0) errors.push('Nenhum colaborador encontrado no arquivo.');
    }
    return { dates, rows, errors, rotation: true };
};

/** CSV modelo do rodízio de 3 semanas (separador ;, com BOM). Padrão: folga sábado e domingo nas 3 semanas. */
export const buildRotationTemplateCsv = (names = []) => {
    const head = ['Colaborador', 'Função', 'Turno', 'Horário', 'Grupo Dom.', 'Almoço', 'Observação'];
    for (let w = 1; w <= ROTATION_WEEKS; w += 1) ROTATION_DAY_LABELS.forEach((d) => head.push(`Semana ${w} ${d}`));
    const body = (names.length ? names : ['Nome do colaborador']).map((name) => {
        const cells = [name, '', '', '', '', '', ''];
        for (let w = 0; w < ROTATION_WEEKS; w += 1) ROTATION_DAY_LABELS.forEach((d) => cells.push(d === 'Sáb' || d === 'Dom' ? 'Folga' : 'Trabalha'));
        return cells;
    });
    const q = (v) => `"${String(v).replace(/"/g, '""')}"`;
    return `${BOM}${[head, ...body].map((r) => r.map(q).join(';')).join('\r\n')}\r\n`;
};

/** Separa de `assignments` (data -> lista) as datas anteriores a `fromIso` (mantidas) e conta o que sai de `fromIso` em diante. */
export const dropAssignmentsFrom = (assignments = {}, fromIso = CYCLE_START) => {
    const kept = {};
    let removed = 0;
    Object.entries(assignments).forEach(([date, list]) => {
        if (date >= fromIso) removed += Array.isArray(list) ? list.length : 0;
        else kept[date] = list;
    });
    return { kept, removed };
};

/**
 * Lê o CSV do ciclo (uma linha por colaborador, uma coluna por data dd/mm/aaaa com Trabalha/Folga/Feriado).
 * Devolve { dates, rows, errors }: `errors` vazio significa arquivo utilizável.
 */
export const parseCycleCsv = (text) => {
    const errors = [];
    const table = parseCsv(text);
    if (table.length < 2) return { dates: [], rows: [], errors: ['O arquivo está vazio ou sem colaboradores.'] };

    const header = table[0].map((h) => String(h).trim());
    const dateCols = [];
    header.forEach((h, col) => {
        const iso = brToIso(h);
        if (iso) dateCols.push({ col, iso });
    });
    if (dateCols.length === 0) {
        if (findRotationColumns(header).found > 0) return parseRotationTable(table, header);
        return { dates: [], rows: [], errors: ['Nenhuma coluna de data (dd/mm/aaaa) ou de semana (Semana 1 Seg ... Semana 3 Dom) encontrada no cabeçalho.'] };
    }

    const dates = dateCols.map((d) => d.iso);
    dates.forEach((iso, i) => {
        if (i > 0 && iso !== addDaysIso(dates[i - 1], 1)) errors.push(`As datas não são consecutivas em ${isoToBr(iso)}.`);
    });

    const fieldCol = {};
    Object.entries(FIELD_ALIASES).forEach(([field, aliases]) => {
        const col = header.findIndex((h) => aliases.includes(normalizeName(h)));
        if (col >= 0) fieldCol[field] = col;
    });
    if (fieldCol.name === undefined) errors.push('Coluna "Colaborador" não encontrada.');

    const rows = [];
    table.slice(1).forEach((cells, line) => {
        const name = String(cells[fieldCol.name] ?? '').trim();
        if (!name) return;
        let days = '';
        dateCols.forEach(({ col, iso }) => {
            const code = STATUS_TO_CODE[normalizeName(cells[col])];
            if (!code) errors.push(`${name}: valor inválido em ${isoToBr(iso)} ("${cells[col] ?? ''}", linha ${line + 2}).`);
            days += code || '?';
        });
        const pick = (f) => (fieldCol[f] === undefined ? '' : String(cells[fieldCol[f]] ?? '').trim());
        rows.push({
            name, role: pick('role'), shift: pick('shift'), hours: pick('hours'),
            group: pick('group'), lunch: pick('lunch'), note: pick('note'), days
        });
    });
    if (rows.length === 0) errors.push('Nenhum colaborador encontrado no arquivo.');
    return { dates, rows, errors };
};

/** Ordem alfabética por nome (sem acento nem caixa, números em ordem natural). */
export const compareByName = (a, b) => {
    const na = normalizeName(a);
    const nb = normalizeName(b);
    return na.localeCompare(nb, 'pt-BR', { numeric: true }) || String(a || '').localeCompare(String(b || ''), 'pt-BR');
};

const STATUS_LABEL = { T: 'Trabalha', F: 'Folga', H: 'Feriado' };

/**
 * Compara o CSV lido (`draftItems`: [{ id, row }], com `dates`) com o ciclo já gravado.
 * Devolve { periodChanged, added, removed, changed, identical }:
 * - changed: [{ id, name, days: [{ iso, from, to }] }] (só dias presentes nos dois, comparados por data)
 * - added / removed: nomes que entram ou saem do ciclo
 */
export const diffCycle = (saved, dates, draftItems) => {
    const savedAssignments = saved?.assignments || {};
    const savedStart = saved?.startDate;
    const periodChanged = Boolean(saved) && (savedStart !== dates[0] || saved.endDate !== dates[dates.length - 1]);
    const changed = [];
    const added = [];
    const seen = new Set();

    draftItems.filter((it) => it.id).forEach(({ id, row }) => {
        seen.add(id);
        const old = savedAssignments[id];
        if (!old) { added.push(row.name); return; }
        const diffs = [];
        dates.forEach((iso, i) => {
            const idx = savedStart ? Math.round((Date.parse(`${iso}T00:00:00Z`) - Date.parse(`${savedStart}T00:00:00Z`)) / 86400000) : -1;
            const from = idx >= 0 ? old.days?.[idx] : undefined;
            const to = row.days?.[i];
            if (from && to && from !== to) diffs.push({ iso, from, to });
        });
        if (diffs.length) changed.push({ id, name: row.name, days: diffs });
    });
    const removed = Object.entries(savedAssignments).filter(([id]) => !seen.has(id)).map(([, a]) => a.name);
    changed.sort((a, b) => compareByName(a.name, b.name));
    added.sort(compareByName);
    removed.sort(compareByName);
    return {
        periodChanged, added, removed, changed,
        identical: Boolean(saved) && !periodChanged && !added.length && !removed.length && !changed.length
    };
};

export const statusLabel = (code) => STATUS_LABEL[code] || code;

/** Folgas e dias de trabalho de uma matriz "TFH...". */
export const countDays = (days) => {
    const s = String(days || '');
    return {
        work: (s.match(/T/g) || []).length,
        off: (s.match(/F/g) || []).length,
        holiday: (s.match(/H/g) || []).length
    };
};

/** Semanas completas (7 dias, de segunda a domingo) em que a pessoa não tem exatamente 2 folgas (feriado conta como descanso). */
export const weeksOutOfPattern = (days, dates) => groupWeeks(dates)
    .filter((w) => w.dates.length === 7)
    .filter((w) => {
        const slice = String(days || '').slice(w.from, w.from + 7);
        const rest = (slice.match(/[FH]/g) || []).length;
        return rest < 2;
    })
    .map((w) => w.number);

/** Dias de descanso (Folga ou Feriado) de uma pessoa dentro de uma semana devolvida por `groupWeeks`. */
export const weekRestCount = (days, week) => {
    const slice = String(days || '').slice(week.from, week.from + week.dates.length);
    return (slice.match(/[FH]/g) || []).length;
};

/** 'two' (2 folgas), 'one' (só 1), 'zero' (nenhuma) ou 'many' (3 ou mais). */
export const classifyRest = (count) => (count === 2 ? 'two' : count === 1 ? 'one' : count === 0 ? 'zero' : 'many');

/** Alterna Trabalha <-> Folga no índice do dia; Feriado (calendário) não muda. */
export const toggleDayCode = (days, index) => {
    const code = String(days || '')[index];
    if (code !== 'T' && code !== 'F') return days;
    return days.slice(0, index) + (code === 'T' ? 'F' : 'T') + days.slice(index + 1);
};

/**
 * Cruza as linhas do CSV com os colaboradores do Hubdesk pelo nome (sem acento/caixa).
 * Devolve { matched: [{ id, row }], unmatched: [row], idle: [colab] } — `idle` são colaboradores ativos que ficaram fora do arquivo.
 */
export const matchCollaborators = (rows, collaborators) => {
    const byName = new Map();
    collaborators.forEach((c) => byName.set(normalizeName(c.name), c));
    const used = new Set();
    const matched = [];
    const unmatched = [];
    rows.forEach((row) => {
        const colab = byName.get(normalizeName(row.name));
        if (colab && !used.has(colab.id)) { matched.push({ id: colab.id, row }); used.add(colab.id); }
        else unmatched.push(row);
    });
    return { matched, unmatched, idle: collaborators.filter((c) => !used.has(c.id)) };
};

/** Documento gravado em `schedule_5x2/cycle`. */
export const buildCycleDoc = (dates, matched) => {
    const assignments = {};
    matched.forEach(({ id, row }) => {
        if (!id || !/^[TFH]+$/.test(row.days) || row.days.length !== dates.length) return;
        assignments[id] = {
            name: row.name, role: row.role, shift: row.shift, hours: row.hours,
            group: row.group, lunch: row.lunch, note: row.note, days: row.days,
            ...(row.pattern ? { pattern: row.pattern } : {})
        };
    });
    return {
        startDate: dates[0],
        endDate: dates[dates.length - 1],
        weeks: groupWeeks(dates).length,
        dayCount: dates.length,
        assignments,
        ...(matched.some((m) => m.row?.pattern) ? { rotationWeeks: ROTATION_WEEKS, rotationAnchor: ROTATION_ANCHOR } : {})
    };
};

/** Status ('T', 'F', 'H') de um colaborador numa data, ou null se a data estiver fora do ciclo. */
export const getCycleDayStatus = (cycle, collaboratorId, iso) => {
    const a = cycle?.assignments?.[collaboratorId];
    if (!a || !cycle.startDate) return null;
    const [y1, m1, d1] = cycle.startDate.split('-').map(Number);
    const [y2, m2, d2] = String(iso).split('-').map(Number);
    const idx = Math.round((Date.UTC(y2, m2 - 1, d2) - Date.UTC(y1, m1 - 1, d1)) / 86400000);
    const code = a.days?.[idx];
    return idx >= 0 && code ? code : null;
};

/** Dia em que a Escala 5x2 passa a valer no sistema: a partir dele o cartão de folga só olha o ciclo. */
export const isCycleActive = (todayIso, cycle = null) => String(todayIso || '') >= (cycle?.startDate || CYCLE_START);

/** Assinatura do colaborador no ciclo: tenta cada identificador conhecido (id, firestoreId, uid). */
export const findCycleAssignment = (cycle, ids = []) => {
    const list = Array.isArray(ids) ? ids : [ids];
    for (const id of list) {
        const a = id ? cycle?.assignments?.[id] : null;
        if (a) return a;
    }
    return null;
};

/**
 * Dias de descanso (Folga ou Feriado) de uma pessoa a partir de `fromIso` (inclusive), em ordem.
 * Devolve [{ iso, code }]; `limit` corta a lista (padrão: todos).
 */
export const upcomingRestDays = (assignment, startDate, fromIso, limit = Infinity) => {
    const days = String(assignment?.days || '');
    if (!days || !startDate) return [];
    const out = [];
    for (let i = 0; i < days.length && out.length < limit; i += 1) {
        const code = days[i];
        if (code !== 'F' && code !== 'H') continue;
        const iso = addDaysIso(startDate, i);
        if (iso >= fromIso) out.push({ iso, code });
    }
    return out;
};

/** Semanas do ciclo com o texto da matriz de cada uma, para a pessoa consultar a própria escala. */
export const personWeeks = (assignment, startDate = CYCLE_START, dayCount = CYCLE_DAYS) => {
    const days = String(assignment?.days || '');
    return groupWeeks(buildCycleDates(startDate, dayCount)).map((w) => ({
        ...w,
        codes: w.dates.map((iso, k) => days[w.from + k] || '?'),
        rest: weekRestCount(days, w)
    }));
};

/**
 * Folgas do mês vindas do ciclo 5x2 (para a Escala de Folgas): data -> colaboradores em Folga ou Feriado.
 * Só vale de `cycle.startDate` em diante. Cada item leva `auto: true` (não se arrasta nem se remove) e
 * `holiday: true` quando o descanso é feriado. `collaborators` são os ativos ({ id, name, ... }).
 */
export const deriveCycleDayOffs = ({ cycle, year, month, collaborators = [] }) => {
    const result = {};
    if (!cycle?.startDate || !cycle.assignments) return result;
    const people = collaborators.filter((c) => c?.id && cycle.assignments[c.id]);
    const last = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
    for (let d = 1; d <= last; d += 1) {
        const iso = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
        const off = [];
        people.forEach((c) => {
            const code = getCycleDayStatus(cycle, c.id, iso);
            if (code === 'F' || code === 'H') off.push({ ...c, auto: true, cycle: true, ...(code === 'H' ? { holiday: true } : {}) });
        });
        if (off.length) result[iso] = off;
    }
    return result;
};
