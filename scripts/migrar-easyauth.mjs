// Migra a credencial do EasyAuth de smart_pre_settings/easyauth (texto puro) para smart_pre_secrets/easyauth (cifrada).
// Rode UMA vez, na raiz do projeto, DEPOIS de definir EASYAUTH_ENC_KEY (a mesma chave que vai para a Vercel).
//
//   Conferir sem gravar:   node scripts/migrar-easyauth.mjs "<caminho da chave admin>" --simular
//   Migrar e conferir:     node scripts/migrar-easyauth.mjs "<caminho da chave admin>"
//   Migrar e apagar o texto puro (só depois de testar o site em produção):
//                          node scripts/migrar-easyauth.mjs "<caminho da chave admin>" --apagar-original
//
// A chave vem da variável de ambiente EASYAUTH_ENC_KEY. A senha nunca é impressa.
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { encryptSecret, decryptSecret, parseKey, SECRET_COLLECTION, SECRET_ID } from '../api/_lib/easyAuth.js';

const require = createRequire(import.meta.url);
const { initializeApp, cert } = require('firebase-admin/app');
const { getFirestore, FieldValue } = require('firebase-admin/firestore');

const [, , keyPath, ...flags] = process.argv;
const simular = flags.includes('--simular');
const apagar = flags.includes('--apagar-original');
if (!keyPath) { console.error('Uso: node scripts/migrar-easyauth.mjs "<chave admin>" [--simular] [--apagar-original]'); process.exit(1); }

const key = parseKey(process.env.EASYAUTH_ENC_KEY);
if (!key) { console.error('Defina EASYAUTH_ENC_KEY (64 caracteres hexadecimais) antes de rodar.'); process.exit(1); }

initializeApp({ credential: cert(JSON.parse(readFileSync(keyPath, 'utf8'))) });
const db = getFirestore();
const original = db.collection('smart_pre_settings').doc('easyauth');
const cofre = db.collection(SECRET_COLLECTION).doc(SECRET_ID);

const snap = await original.get();
if (!snap.exists) {
    const jaMigrado = (await cofre.get()).exists;
    console.log(jaMigrado ? 'Nada a migrar: o texto puro já não existe e o cofre cifrado já está preenchido.' : 'Nenhuma credencial encontrada nos dois lugares.');
    process.exit(0);
}
const { email, password } = snap.data();
if (!email || !password) { console.error('O documento original não tem e-mail e senha. Nada migrado.'); process.exit(1); }
console.log(`Credencial encontrada (e-mail ${email}, senha com ${String(password).length} caracteres).`);

if (simular) { console.log('SIMULAÇÃO: nada foi gravado.'); process.exit(0); }

await cofre.set({ email, password: encryptSecret(password, key), updatedAt: FieldValue.serverTimestamp(), updatedBy: 'migracao' });
const lido = (await cofre.get()).data();
if (decryptSecret(lido.password, key) !== password) { console.error('A conferência falhou: a senha decifrada não bate. Original mantido.'); process.exit(1); }
console.log('Cofre cifrado gravado e conferido (decifrou igual ao original).');

if (apagar) {
    await original.delete();
    console.log('Texto puro apagado de smart_pre_settings/easyauth.');
} else {
    console.log('O texto puro continua em smart_pre_settings/easyauth. Teste o site e rode de novo com --apagar-original.');
}
process.exit(0);
