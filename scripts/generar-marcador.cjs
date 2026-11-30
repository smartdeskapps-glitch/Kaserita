// Convierte scripts/medir-telefono.js en una sola línea lista para usar como marcador (bookmarklet):
//   node scripts/generar-marcador.cjs
// Escribe scripts/medir-telefono.bookmarklet.txt y comprueba las reglas que exigen los navegadores
// (solo ASCII y sin los caracteres %, # ni //, que rompen o recortan una URL "javascript:").
const fs = require('fs'), path = require('path');
const fuente = fs.readFileSync(path.join(__dirname, 'medir-telefono.js'), 'utf8');
const codigo = fuente.split('\n')
  .filter(l => !/^\s*\/\//.test(l))      // quita las líneas de comentario
  .map(l => l.trim())
  .filter(Boolean)
  .join(' ');
const problemas = [];
if (/[^\x20-\x7e]/.test(codigo)) problemas.push('contiene caracteres no ASCII');
if (codigo.includes('%')) problemas.push('contiene %');
if (codigo.includes('#')) problemas.push('contiene #');
if (codigo.includes('//')) problemas.push('contiene //');
if (problemas.length) { console.error('El marcador no es válido: ' + problemas.join(', ')); process.exit(1); }
const salida = 'javascript:' + codigo;
fs.writeFileSync(path.join(__dirname, 'medir-telefono.bookmarklet.txt'), salida + '\n');
console.log('Marcador generado: ' + salida.length + ' caracteres -> scripts/medir-telefono.bookmarklet.txt');
