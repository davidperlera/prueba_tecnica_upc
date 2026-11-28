// Análisis rápido de productos.csv (solo lectura). Uso: node ia/planes/analisis-csv.js data/productos.csv
const fs = require('fs');
let text = fs.readFileSync(process.argv[2], 'utf8');
const hasBom = text.charCodeAt(0) === 0xfeff;
if (hasBom) text = text.slice(1);

// Parser RFC 4180 mínimo: comillas, comillas escapadas, CRLF/LF
function parse(t) {
  const rows = []; let row = [], f = '', q = false, line = 1, startLine = 1;
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (q) {
      if (c === '"' && t[i + 1] === '"') { f += '"'; i++; }
      else if (c === '"') q = false;
      else { if (c === '\n') line++; f += c; }
    } else if (c === '"') q = true;
    else if (c === ',') { row.push(f); f = ''; }
    else if (c === '\r') {}
    else if (c === '\n') { row.push(f); rows.push({ line: startLine, cells: row }); row = []; f = ''; line++; startLine = line; }
    else f += c;
  }
  if (f !== '' || row.length) { row.push(f); rows.push({ line: startLine, cells: row }); }
  return rows;
}

const all = parse(text).filter(r => !(r.cells.length === 1 && r.cells[0] === ''));
const header = all[0].cells; const data = all.slice(1);
const H = Object.fromEntries(header.map((h, i) => [h, i]));
const out = [];
const log = (...a) => out.push(a.join(' '));
const raw = fs.readFileSync(process.argv[2], 'utf8');
log('BOM:', hasBom, '| saltos de línea:', raw.includes('\r\n') ? 'CRLF' : 'LF');
log('Encabezado:', header.join(' | '), `(${header.length} columnas)`);
log('Filas de datos:', data.length);
const colCounts = {};
data.forEach(r => { colCounts[r.cells.length] = (colCounts[r.cells.length] || []).concat(r.cells[0]); });
for (const [n, ids] of Object.entries(colCounts)) log(`  ${n} columnas: ${ids.length} filas`, n != header.length ? `-> Ids ${ids.join(', ')}` : '');

const get = (r, k) => r.cells[H[k]] ?? '';
const quoted = raw.split(/\r?\n/).map((l, i) => [i + 1, l]).filter(([, l]) => l.includes('"'));
log('Líneas con comillas:', quoted.map(([n, l]) => `L${n}: ${l}`).join('\n   '));

// Filas >9 columnas: descripción unida
data.filter(r => r.cells.length > header.length).forEach(r => {
  log(`  Id ${r.cells[0]} línea ${r.line}: columnas extra ->`, JSON.stringify(r.cells));
});

// Normalización para filas con columnas extra (unir sobrantes en descripción)
const norm = data.map(r => {
  let c = r.cells;
  if (c.length > header.length) {
    const extra = c.length - header.length;
    c = [c[0], c.slice(1, 2 + extra).join(','), ...c.slice(2 + extra)];
  }
  return { line: r.line, c, o: Object.fromEntries(header.map((h, i) => [h, c[i] ?? ''])) };
});

log('\n== UpcCode ==');
const upcs = norm.map(r => ({ id: r.o.Id, line: r.line, raw: r.o.UpcCode, t: r.o.UpcCode.trim() }));
const bad = upcs.filter(u => !/^\d{12}$/.test(u.t));
log('No cumplen ^\\d{12}$ (tras trim):', bad.length);
bad.forEach(u => log(`  Id ${u.id} L${u.line}: ${JSON.stringify(u.raw)} (len ${u.t.length})`));
const ws = upcs.filter(u => u.raw !== u.t);
log('Con espacios alrededor:', ws.length, ws.map(u => `Id ${u.id} ${JSON.stringify(u.raw)}`).join('; '));
const lead0 = upcs.filter(u => /^0/.test(u.t));
log('Con cero a la izquierda:', lead0.length, lead0.map(u => `Id ${u.id} ${u.t}`).join('; '));
const byUpc = {};
upcs.forEach(u => (byUpc[u.t] ||= []).push(u));
const dup = Object.entries(byUpc).filter(([, v]) => v.length > 1);
log('UPC repetidos:', dup.length);
dup.forEach(([k, v]) => {
  const rows = v.map(u => norm.find(r => r.line === u.line));
  const identical = rows.every(r => r.c.join('|') === rows[0].c.join('|'));
  log(`  ${k}: ${identical ? 'FILAS IDÉNTICAS' : 'filas distintas'}`);
  rows.forEach(r => log(`     L${r.line}: ${r.c.join(' | ')}`));
});
// UPC que colisionarían si se rellenan con ceros
bad.filter(u => /^\d+$/.test(u.t) && u.t.length < 12).forEach(u => {
  const p = u.t.padStart(12, '0');
  log(`  Si se rellena Id ${u.id} -> ${p}: ${byUpc[p] ? 'CHOCA con Id ' + byUpc[p].map(x => x.id).join(',') : 'no choca'}`);
});

log('\n== Categorías ==');
const cats = {}, subs = {};
norm.forEach(r => {
  const cRaw = r.o.CategoryCode, sRaw = r.o.SubCategoryCode;
  const c = cRaw.trim().toUpperCase(), s = sRaw.trim().toUpperCase();
  if (c) (cats[c] ||= new Set()).add(JSON.stringify(cRaw));
  if (s) (subs[s] ||= { cats: new Set(), raws: new Set() }), subs[s].cats.add(c || '(vacía)'), subs[s].raws.add(JSON.stringify(sRaw));
});
log('Categorías distintas (normalizadas):', Object.keys(cats).length, Object.keys(cats).sort().join(', '));
const rawCats = new Set(norm.map(r => r.o.CategoryCode).filter(Boolean));
log('Categorías distintas (crudas):', rawCats.size, [...rawCats].map(x => JSON.stringify(x)).join(', '));
log('Subcategorías distintas (normalizadas):', Object.keys(subs).length);
Object.entries(subs).sort().forEach(([s, v]) => log(`  ${s} -> cat ${[...v.cats].join(',')}  crudos: ${[...v.raws].join(',')}`));
const multi = Object.entries(subs).filter(([, v]) => v.cats.size > 1);
log('SubCategoryCode bajo más de una categoría:', multi.length ? multi.map(([s, v]) => `${s}: ${[...v.cats]}`).join('; ') : 'ninguno');
const prefixMismatch = norm.filter(r => {
  const c = r.o.CategoryCode.trim().toUpperCase(), s = r.o.SubCategoryCode.trim().toUpperCase();
  return c && s && !s.startsWith(c + '-');
});
log('Subcategoría cuyo prefijo no coincide con la categoría:', prefixMismatch.map(r => `Id ${r.o.Id} L${r.line}: ${r.o.CategoryCode}/${r.o.SubCategoryCode}`).join('; ') || 'ninguna');
const caseIssues = norm.filter(r => ['CategoryCode', 'SubCategoryCode'].some(k => r.o[k] !== r.o[k].trim().toUpperCase()));
log('Códigos con minúsculas/espacios:', caseIssues.map(r => `Id ${r.o.Id}: ${JSON.stringify(r.o.CategoryCode)}/${JSON.stringify(r.o.SubCategoryCode)}`).join('; ') || 'ninguno');

log('\n== Vacíos y espacios por columna ==');
header.forEach(h => {
  const empty = norm.filter(r => r.o[h].trim() === '');
  const spaces = norm.filter(r => r.o[h] !== r.o[h].trim() || /\s{2,}/.test(r.o[h]));
  log(`  ${h}: vacíos ${empty.length}${empty.length ? ' (Ids ' + empty.map(r => r.o.Id).join(',') + ')' : ''}; espacios extra ${spaces.length}${spaces.length ? ' (Ids ' + spaces.map(r => r.o.Id).join(',') + ')' : ''}`);
});

log('\n== Fechas ==');
const iso = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})Z$/;
const validIso = s => { const m = iso.exec(s); if (!m) return false; const d = new Date(s); return !isNaN(d) && d.toISOString().slice(0, 19) + 'Z' === s; };
['DateAdded', 'UpdatedDate'].forEach(h => {
  const bads = norm.filter(r => !validIso(r.o[h].trim()));
  log(`  ${h} no ISO UTC válidas: ${bads.length}`);
  bads.forEach(r => log(`     Id ${r.o.Id} L${r.line}: ${JSON.stringify(r.o[h])} ${iso.test(r.o[h].trim()) ? '(formato ok, fecha imposible)' : '(formato distinto)'}`));
});
const inv = norm.filter(r => validIso(r.o.DateAdded) && validIso(r.o.UpdatedDate) && r.o.UpdatedDate < r.o.DateAdded);
log('  UpdatedDate < DateAdded:', inv.map(r => `Id ${r.o.Id} (${r.o.DateAdded} > ${r.o.UpdatedDate})`).join('; ') || 'ninguno');

log('\n== Id ==');
const byId = {};
norm.forEach(r => (byId[r.o.Id] ||= []).push(r));
const dupIds = Object.entries(byId).filter(([, v]) => v.length > 1);
log('Ids distintos:', Object.keys(byId).length, '| repetidos:', dupIds.length);
dupIds.forEach(([k, v]) => { log(`  Id ${k}:`); v.forEach(r => log(`     L${r.line}: ${r.c.join(' | ')}`)); });
const nonNum = norm.filter(r => !/^\d+$/.test(r.o.Id.trim()));
log('Ids no numéricos:', nonNum.map(r => JSON.stringify(r.o.Id)).join(', ') || 'ninguno');
const nums = norm.map(r => +r.o.Id).filter(n => !isNaN(n));
log('Rango Id:', Math.min(...nums), '-', Math.max(...nums));
const missing = []; for (let i = 1; i <= Math.max(...nums); i++) if (!byId[i]) missing.push(i);
log('Ids faltantes en el rango:', missing.join(', ') || 'ninguno');

log('\n== Usuarios ==');
log('AddedBy:', [...new Set(norm.map(r => r.o.AddedBy))].join(', '));
log('ModifiedBy:', [...new Set(norm.map(r => r.o.ModifiedBy))].join(', '));
console.log(out.join('\n'));
