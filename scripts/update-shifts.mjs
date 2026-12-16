// Atualiza o campo `shift` dos colaboradores para os turnos oficiais (Abertura, Intermediário, Encerramento),
// conforme a planilha "ETECC - Organização Suporte Técnico" (aba "Escala 5x2 - Suporte Interno", coluna HORÁRIO).
// 08:00–16:12 = Abertura, 09:00–17:12 = Intermediário, 11:48–20:00 = Encerramento, 09:00–18:24 = Gestão.
// Os leitores da Qualidade ficam sem turno (campo `shift` vazio).
//
// Uso (por padrão só LISTA, não grava nada):
//   $env:GOOGLE_APPLICATION_CREDENTIALS = "C:\caminho\service-account.json"
//   node scripts/update-shifts.mjs            # simulação
//   node scripts/update-shifts.mjs --apply    # grava
//
// Só o campo `shift` é alterado. O app já traduz os nomes antigos (Manhã I, Manhã II, Tarde, Noturno) na leitura,
// então rodar este script não é obrigatório para as telas; ele corrige quem mudou de turno de verdade.

import { initializeApp, applicationDefault } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { shiftFromHours } from '../src/utils/shifts.js';
import { normalizeName } from '../src/utils/schedule5x2Cycle.js';

// Nome, horário (planilha)
const ROSTER = [
    ['Danilo dos Santos Amaro', '08:00–16:12'],
    ['Thiago Nathan', '08:00–16:12'],
    ['Victor Silva Alves', '08:00–16:12'],
    ['Lucas Werner', '09:00–17:12'],
    ['Ana Beatriz Jesus', '08:00–16:12'],
    ['Sarah Almeida', '08:00–16:12'],
    ['Gustavo Mistro', '08:00–16:12'],
    ['Luiz Guilherme', '09:00–17:12'],
    ['Alejandro Eduardo', '09:00–17:12'],
    ['Ana Beatriz Pereira', '09:00–17:12'],
    ['Carolini Pontes', '09:00–17:12'],
    ['Luana Angelo', '09:00–17:12'],
    ['Jefferson Ribeiro', '09:00–17:12'],
    ['Eduardo Silva Veira', '11:48–20:00'],
    ['Heitor Hugo', '11:48–20:00'],
    ['Henri Suzuki', '11:48–20:00'],
    ['Pedro Pinze', '11:48–20:00'],
    ['Douglas Ferreira Cruz', '11:48–20:00'],
    // Gestão (liderança e supervisão): 09:00–18:24
    ['Eduardo Caetano', '09:00–18:24'],
    ['Pedro Silva', '09:00–18:24']
];

// Leitores (nível Qualidade): só visualizam dados, não têm turno nem entram na força operacional
const READERS = ['Ivo Eliseu', 'Thatiane Ribeiro', 'Michelle Gomes', 'Teste Qualidade'];

const apply = process.argv.includes('--apply');

initializeApp({ credential: applicationDefault() });
const db = getFirestore();

const snap = await db.collection('collaborators').get();
const people = snap.docs.map((d) => ({ ref: d.ref, id: d.id, ...d.data() }));

// Nome igual (sem acento/caixa) ou, se houver um único candidato, um nome contido no outro
const findPerson = (name) => {
    const target = normalizeName(name);
    const exact = people.filter((p) => normalizeName(p.name) === target);
    if (exact.length === 1) return exact[0];
    const near = people.filter((p) => {
        const n = normalizeName(p.name);
        return n && (n.includes(target) || target.includes(n));
    });
    return near.length === 1 ? near[0] : null;
};

const updates = [];
const notFound = [];
const seen = new Set();
READERS.forEach((name) => {
    const person = findPerson(name);
    if (person && person.shift) updates.push({ person, name, from: person.shift, to: '' });
    if (person) seen.add(person.id);
});
let same = 0;

for (const [name, hours] of ROSTER) {
    const shift = shiftFromHours(hours);
    const person = findPerson(name);
    if (!person) { notFound.push(name); continue; }
    seen.add(person.id);
    if (person.shift === shift) { same += 1; continue; }
    updates.push({ person, name, from: person.shift ?? '(vazio)', to: shift });
}

console.log(`\nColaboradores no banco: ${people.length} | na planilha: ${ROSTER.length}`);
console.log(`Já corretos: ${same} | a atualizar: ${updates.length} | da planilha sem cadastro: ${notFound.length}\n`);
updates.forEach((u) => console.log(`  ${u.person.name}: ${u.from} -> ${u.to}`));
if (notFound.length) console.log(`\nSem correspondência no banco (confira o nome): ${notFound.join(', ')}`);
const outsiders = people.filter((p) => p.active !== false && !seen.has(p.id)).map((p) => `${p.name} (${p.shift ?? 'sem turno'})`);
if (outsiders.length) console.log(`\nAtivos no banco que não estão na planilha (não alterados): ${outsiders.join(', ')}`);

if (!apply) {
    console.log('\nSimulação: nada foi gravado. Rode com --apply para gravar.');
} else if (updates.length) {
    const batch = db.batch();
    updates.forEach((u) => batch.update(u.person.ref, { shift: u.to }));
    await batch.commit();
    console.log(`\nGravado: ${updates.length} colaboradores atualizados.`);
}
