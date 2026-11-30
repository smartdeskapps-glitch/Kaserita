const fs = require('fs'), path = require('path');
const root = process.argv[2];
const main = fs.readFileSync(path.join(root, 'src/main.jsx'), 'utf8').split('\n');
const files = [];
(function walk(d){ for (const f of fs.readdirSync(d)) { const p = path.join(d,f); const s = fs.statSync(p); if (s.isDirectory()) walk(p); else if (/\.(jsx?|js)$/.test(f) && !/\.test\./.test(f) && p !== path.join(root,'src/main.jsx')) files.push(p); } })(path.join(root,'src'));
const src = Object.fromEntries(files.map(f=>[path.relative(root,f), fs.readFileSync(f,'utf8')]));
const re = /const \[(\w+), (set\w+)\] = useState\(/;
const estados = [];
main.forEach((l,i)=>{ const m = l.match(re); if (m) estados.push({ valor:m[1], setter:m[2], linea:i+1 }); });
const mainTxt = main.join('\n');
const grupos = {};
for (const e of estados) {
  const usan = Object.keys(src).filter(f => new RegExp('\\b('+e.valor+'|'+e.setter+')\\b').test(src[f])).map(f=>f.replace('src/','')).sort();
  const usosMain = (mainTxt.match(new RegExp('\\b('+e.valor+'|'+e.setter+')\\b','g'))||[]).length - 2; // sin la declaracion
  e.archivos = usan; e.usosMain = usosMain;
  const k = usan.join(' + ') || '(solo main.jsx)';
  (grupos[k] = grupos[k] || []).push(e);
}
const orden = Object.entries(grupos).sort((a,b)=>b[1].length-a[1].length);
console.log('estados totales:', estados.length);
console.log('\n== grupos por archivos que los usan (fuera de main.jsx) — top 18 ==');
for (const [k, v] of orden.slice(0,18)) console.log(String(v.length).padStart(3), '|', k.slice(0,120));
const soloUno = estados.filter(e=>e.archivos.length<=2);
console.log('\nestados usados por <=2 archivos ademas de main.jsx:', soloUno.length, 'de', estados.length);
const compartidos = estados.filter(e=>e.archivos.length>=4).map(e=>`${e.valor}(${e.archivos.length})`);
console.log('compartidos por >=4 archivos:', compartidos.length, '->', compartidos.slice(0,40).join(', '));

// Detalle por racimo: node scripts/analizar-estado.cjs <raiz> --detalle
if (process.argv.includes('--detalle')) {
  for (const [k, v] of orden.slice(0, 9)) {
    console.log('\n### ' + k + '  (' + v.length + ' estados)');
    console.log(v.map(e => e.valor + '@' + e.linea).join(', '));
  }
}
