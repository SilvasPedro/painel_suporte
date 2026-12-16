// Atualiza o horário de almoço (campo `lunch`) de cada colaborador na Escala 5x2 (documento schedule_5x2/cycle),
// conforme a planilha "ETECC - Organização Suporte Técnico", aba "Relac. Colaboradores", coluna ALMOÇO.
// Só o campo `lunch` é alterado (dias, turno, horário, grupo e observação ficam como estão).
//
// Uso (por padrão só LISTA, não grava nada):
//   $env:GOOGLE_APPLICATION_CREDENTIALS = "C:\caminho\service-account.json"
//   node scripts/update-lunch.mjs            # simulação
//   node scripts/update-lunch.mjs --apply    # grava

import { initializeApp, applicationDefault } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { normalizeName } from '../src/utils/schedule5x2Cycle.js';

const LUNCH = [
    ['Alejandro Eduardo', '13:00–14:00'],
    ['Ana Beatriz Jesus', '12:00–13:00'],
    ['Ana Beatriz Pereira', '13:30–14:30'],
    ['Carolini Pontes', '13:30–14:30'],
    ['Danilo dos Santos Amaro', '12:30–13:30'],
    ['Douglas Ferreira Cruz', '15:30–16:30'],
    ['Eduardo Caetano', '12:00–13:00'],
    ['Eduardo Silva Veira', '14:30–15:30'],
    ['Gustavo Mistro', '12:30–13:30'],
    ['Heitor Hugo', '14:30–15:30'],
    ['Henri Suzuki', '15:30–16:30'],
    ['Jefferson Ribeiro', '13:30–14:30'],
    ['Luana Angelo', '13:00–14:00'],
    ['Lucas Werner', '13:00–14:00'],
    ['Luiz Guilherme', '13:30–14:30'],
    ['Pedro Pinze', '15:30–16:30'],
    ['Pedro Silva', '13:00–14:00'],
    ['Sarah Almeida', '12:30–13:30'],
    ['Thiago Nathan', '12:00–13:00'],
    ['Victor Silva Alves', '12:00–13:00']
];

const apply = process.argv.includes('--apply');

initializeApp({ credential: applicationDefault() });
const db = getFirestore();
const ref = db.doc('schedule_5x2/cycle');
const snap = await ref.get();
if (!snap.exists) { console.error('Documento schedule_5x2/cycle não encontrado.'); process.exit(1); }
const assignments = snap.data().assignments || {};
const entries = Object.entries(assignments);

const find = (name) => {
    const target = normalizeName(name);
    const exact = entries.filter(([, a]) => normalizeName(a.name) === target);
    if (exact.length === 1) return exact[0];
    const near = entries.filter(([, a]) => { const n = normalizeName(a.name); return n && (n.includes(target) || target.includes(n)); });
    return near.length === 1 ? near[0] : null;
};

const updates = {};
const notFound = [];
let same = 0;
const seen = new Set();
for (const [name, lunch] of LUNCH) {
    const hit = find(name);
    if (!hit) { notFound.push(name); continue; }
    const [id, a] = hit;
    seen.add(id);
    if ((a.lunch || '').replace(/\s/g, '') === lunch) { same += 1; continue; }
    updates[`assignments.${id}.lunch`] = lunch;
    console.log(`  ${a.name}: ${a.lunch || '(vazio)'} -> ${lunch}`);
}
console.log(`\nJá corretos: ${same} | a atualizar: ${Object.keys(updates).length} | sem correspondência na escala: ${notFound.length}`);
if (notFound.length) console.log(`Sem correspondência (confira o nome): ${notFound.join(', ')}`);
const outside = entries.filter(([id]) => !seen.has(id)).map(([, a]) => a.name);
if (outside.length) console.log(`Na escala 5x2 mas fora da planilha (não alterados): ${outside.join(', ')}`);

if (!apply) console.log('\nSimulação: nada foi gravado. Rode com --apply para gravar.');
else if (Object.keys(updates).length) { await ref.update(updates); console.log('\nGravado.'); }
