// Gera data/emblemas.json (nome do clube -> URL do emblema) para TODAS as equipas dos dados.
// Uso (num computador com internet):  node tools/emblemas.js /tmp/full.json
// Lê jogos e "ligas" do JSON completo, procura cada clube na TheSportsDB e lista os que não encontrou.
const fs = require('fs'); const path = require('path'); const { procurar } = require('./emblemas-lib.js');
const src = fs.readFileSync(process.argv[2] || '/tmp/full.json', 'utf8');
const full = JSON.parse(process.argv[2] && process.argv[2].endsWith('.html') ? src.match(/<script type="application\/json" id="app-data">([\s\S]*?)<\/script>/)[1].replace(/<\\\//g, '</') : src);
const out = path.join(__dirname, '..', 'data', 'emblemas.json');
let mapa = {}; try { mapa = JSON.parse(fs.readFileSync(out, 'utf8')); } catch {}
const eq = new Map();
for (const j of full.jogos || []) { eq.set(j.casa, j.pais); eq.set(j.fora, j.pais); }
for (const [k, v] of Object.entries(full.ligas || {})) for (const r of v.tabela || []) if (!eq.has(r[0])) eq.set(r[0], k.split('|')[0]);
(async () => {
  const falta = []; let n = 0;
  for (const [nome, pais] of eq) {
    if (mapa[nome]) continue;
    const lento = async (u, o) => { await new Promise((r) => setTimeout(r, 2200)); return fetch(u, o); }; // a chave pública limita os pedidos
    try { const u = await procurar(nome, pais, lento); if (u) mapa[nome] = u; else falta.push(nome); } catch (e) { falta.push(nome + ' (erro ' + e.message + ')'); }
    if (++n % 25 === 0) fs.writeFileSync(out, JSON.stringify(mapa));
  }
  fs.writeFileSync(out, JSON.stringify(mapa, null, 0));
  console.log(`${Object.keys(mapa).length} emblemas guardados em data/emblemas.json; sem emblema: ${falta.length}`);
  if (falta.length) console.log(falta.join('\n'));
})();
