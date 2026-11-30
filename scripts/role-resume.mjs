import { readFileSync, writeFileSync, renameSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { check } from './resume-voice.cjs';

const [command, role, source, pdf] = process.argv.slice(2);
if (!['seal', 'edit'].includes(command) || !['netflix', 'charlie-health'].includes(role) || !source || (command === 'seal' && !pdf)) {
  throw new Error('Usage: node scripts/role-resume.mjs edit ROLE OUTPUT.yaml | seal ROLE SOURCE.yaml RENDERED.pdf');
}
const bytes = Buffer.from(process.env.RESUME_KEY ?? '', 'base64');
const key = await crypto.subtle.importKey('raw', bytes, 'AES-GCM', false, ['encrypt', 'decrypt']);
const folder = fileURLToPath(new URL('../resume/roles/', import.meta.url));
const path = join(folder, role + '.json');
function params(kind, iv) {
  return { name: 'AES-GCM', iv, additionalData: Buffer.from(role + '/' + kind) };
}
async function seal(kind, data) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const result = await crypto.subtle.encrypt(params(kind, iv), key, data);
  return Buffer.concat([iv, Buffer.from(result)]).toString('base64');
}
if (command === 'edit') {
  const data = Buffer.from(JSON.parse(readFileSync(path)).yaml, 'base64');
  const plain = await crypto.subtle.decrypt(params('yaml', data.subarray(0, 12)), key, data.subarray(12));
  writeFileSync(source, Buffer.from(plain), { mode: 0o600, flag: 'wx' });
} else {
  const yaml = readFileSync(source);
  const problems = check(yaml.toString());
  if (problems.length) throw new Error(JSON.stringify(problems));
  const bundle = { yaml: await seal('yaml', yaml), pdf: await seal('pdf', readFileSync(pdf)) };
  writeFileSync(path + '.tmp', JSON.stringify(bundle) + '\n');
  renameSync(path + '.tmp', path);
}
