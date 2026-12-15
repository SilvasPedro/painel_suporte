/**
 * Escala de Plantão (domingos) alimentada pela Escala 5x2.
 *
 * Quem trabalha ("T") num domingo no ciclo `schedule_5x2/cycle` entra sozinho no plantão daquele dia.
 * Nada disso é gravado em `sunday_schedules`: os plantonistas automáticos são calculados na hora
 * (como as folgas do ciclo na Escala de Folgas) e levam `auto: true`. Lançamentos manuais continuam
 * valendo e se somam aos automáticos, sem repetir ninguém.
 */
import { addDaysIso, getCycleDayStatus, weekdayOfIso } from './schedule5x2Cycle';

const pad = (n) => String(n).padStart(2, '0');

/** Domingos (aaaa-mm-dd) de um mês (month: 0 a 11). */
export const sundaysOfMonthIso = (year, month) => {
    const out = [];
    const last = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
    for (let d = 1; d <= last; d += 1) {
        const iso = `${year}-${pad(month + 1)}-${pad(d)}`;
        if (weekdayOfIso(iso) === 0) out.push(iso);
    }
    return out;
};

/** A data está dentro do período do ciclo (início e fim gravados em `schedule_5x2/cycle`)? */
export const isDateInCycle = (cycle, iso) =>
    Boolean(cycle?.startDate && cycle?.endDate) && iso >= cycle.startDate && iso <= cycle.endDate;

/**
 * Plantonistas vindos do ciclo 5x2: data -> colaboradores que trabalham no domingo.
 * `collaborators` são os ativos ({ id, name, shift, role, photoURL }). Só entram datas dentro do ciclo.
 */
export const deriveCyclePlantao = ({ cycle, sundays = [], collaborators = [] }) => {
    const result = {};
    if (!cycle?.startDate || !cycle.assignments) return result;
    const people = collaborators.filter((c) => c?.id && cycle.assignments[c.id]);
    sundays.forEach((iso) => {
        if (!isDateInCycle(cycle, iso)) return;
        const working = people
            .filter((c) => getCycleDayStatus(cycle, c.id, iso) === 'T')
            .map((c) => ({ ...c, auto: true, cycle: true }));
        result[iso] = working;
    });
    return result;
};

/** Automáticos do 5x2 primeiro, depois os lançamentos manuais que não repetem ninguém. */
export const mergePlantao = (autoList = [], manualList = []) => {
    const ids = new Set(autoList.map((c) => c.id));
    return [...autoList, ...(manualList || []).filter((c) => !ids.has(c.id))];
};

/**
 * Próximos domingos de trabalho de uma pessoa no ciclo 5x2, a partir de `fromIso` (inclusive).
 * `assignment` é `cycle.assignments[id]`. Devolve datas aaaa-mm-dd em ordem.
 */
export const upcomingWorkSundays = (assignment, startDate, fromIso, limit = Infinity) => {
    const days = String(assignment?.days || '');
    if (!days || !startDate) return [];
    const out = [];
    for (let i = 0; i < days.length && out.length < limit; i += 1) {
        if (days[i] !== 'T') continue;
        const iso = addDaysIso(startDate, i);
        if (iso >= fromIso && weekdayOfIso(iso) === 0) out.push(iso);
    }
    return out;
};
