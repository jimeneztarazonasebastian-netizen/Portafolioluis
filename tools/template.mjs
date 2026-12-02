import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const INDEX_PATH = path.join(ROOT, 'index.html');
const TEMPLATE_PATH = path.join(ROOT, 'src', 'template.html');

const BUNDLE_TPL_RE = /<script type="__bundler\/template">\s*([\s\S]*?)\s*<\/script>/;

function extract() {
  const html = fs.readFileSync(INDEX_PATH, 'utf8');
  const match = html.match(BUNDLE_TPL_RE);
  if (!match) {
    throw new Error('No se encontró <script type="__bundler/template"> en index.html');
  }
  const tpl = JSON.parse(match[1]);
  fs.mkdirSync(path.dirname(TEMPLATE_PATH), { recursive: true });
  fs.writeFileSync(TEMPLATE_PATH, tpl.replace(/\r\n/g, '\n'), 'utf8');
  console.log(`Extraído src/template.html (${tpl.length} bytes en formato CRLF)`);
}

function parseDict(tpl, varName) {
  const re = new RegExp(`var\\s+${varName}\\s*=\\s*(\\{[\\s\\S]*?\\n\\s*\\});`);
  const match = tpl.match(re);
  if (!match) {
    throw new Error(`No se encontró "var ${varName} = {...};" en src/template.html`);
  }
  const obj = vm.runInNewContext(`(${match[1]})`, Object.create(null));
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) {
    throw new Error(`${varName} no evaluó a un objeto válido`);
  }
  return obj;
}

function checkBijective(dict, name) {
  const seen = new Map();
  const duplicates = [];
  for (const [es, en] of Object.entries(dict)) {
    if (typeof en !== 'string') {
      throw new Error(`Valor no string en ${name} para clave "${es}"`);
    }
    if (seen.has(en)) {
      duplicates.push(`"${en}" <- "${seen.get(en)}" y "${es}"`);
    } else {
      seen.set(en, es);
    }
  }
  if (duplicates.length > 0) {
    throw new Error(
      `Valores duplicados en ${name} (rompe invertir(${name})):\n  - ` +
        duplicates.join('\n  - ')
    );
  }
}

function validateTemplate(tpl) {
  const dcOpen = /<x-dc(?:\s[^>]*)?>/i.exec(tpl);
  const dcCloseIdx = tpl.lastIndexOf('</x-dc>');
  if (!dcOpen || dcCloseIdx === -1 || dcCloseIdx < dcOpen.index) {
    throw new Error('No se encontró un bloque <x-dc>...</x-dc> válido en src/template.html');
  }
  const dcBody = tpl.slice(dcOpen.index + dcOpen[0].length, dcCloseIdx);
  if (dcBody.includes('{{')) {
    throw new Error('Se encontró "{{" dentro de <x-dc>...</x-dc>, lo cual rompe el motor dc-runtime');
  }

  const esEn = parseDict(tpl, 'ES_EN');
  const altEsEn = parseDict(tpl, 'ALT_ES_EN');
  checkBijective(esEn, 'ES_EN');
  checkBijective(altEsEn, 'ALT_ES_EN');

  return {
    esEnCount: Object.keys(esEn).length,
    altCount: Object.keys(altEsEn).length,
  };
}

function check() {
  const tpl = fs.readFileSync(TEMPLATE_PATH, 'utf8');
  const stats = validateTemplate(tpl);
  console.log(
    `Validación OK: sin "{{" en <x-dc>, ES_EN (${stats.esEnCount} entradas biyectivas), ALT_ES_EN (${stats.altCount} entradas biyectivas)`
  );
  return tpl;
}

function pack() {
  const tpl = check();
  const tplCRLF = tpl.replace(/\r?\n/g, '\r\n');
  const encoded = JSON.stringify(tplCRLF).replace(/\//g, '\\u002F');

  const rawIndex = fs.readFileSync(INDEX_PATH, 'utf8').replace(/\r\n/g, '\n');
  if (!BUNDLE_TPL_RE.test(rawIndex)) {
    throw new Error('No se encontró <script type="__bundler/template"> en index.html');
  }
  const updated = rawIndex.replace(
    BUNDLE_TPL_RE,
    () => `<script type="__bundler/template">\n${encoded}\n  </script>`
  );
  fs.writeFileSync(INDEX_PATH, updated, 'utf8');
  console.log(`Empaquetado src/template.html -> index.html (${encoded.length} chars JSON)`);
}

const cmd = process.argv[2];
if (cmd === 'extract') {
  extract();
} else if (cmd === 'pack') {
  pack();
} else if (cmd === 'check') {
  check();
} else {
  console.error('Uso: node tools/template.mjs <extract|pack|check>');
  process.exit(1);
}
