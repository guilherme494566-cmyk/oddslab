// Gera data/emblemas.json (nome do clube -> URL do emblema) para TODAS as equipas dos dados.
// Uso (num computador com internet):  node tools/emblemas.js /tmp/full.json
// Lê jogos e "ligas" do JSON completo, procura cada clube na TheSportsDB e lista os que não encontrou.
const fs = require('fs'); const path = require('path'); const { procurar, escolher } = require('./emblemas-lib.js');
const T0 = Date.now(), LIMITE = 12 * 60 * 1000; const pool = [];
const src = fs.readFileSync(process.argv[2] || '/tmp/full.json', 'utf8');
const full = JSON.parse(process.argv[2] && process.argv[2].endsWith('.html') ? src.match(/<script type="application\/json" id="app-data">([\s\S]*?)<\/script>/)[1].replace(/<\\\//g, '</') : src);
const out = path.join(__dirname, '..', 'data', 'emblemas.json');
let mapa = {}; try { mapa = JSON.parse(fs.readFileSync(out, 'utf8')); } catch {}
const eq = new Map();
for (const j of full.jogos || []) { eq.set(j.casa, j.pais); eq.set(j.fora, j.pais); }
for (const [k, v] of Object.entries(full.ligas || {})) for (const r of v.tabela || []) if (!eq.has(r[0])) eq.set(r[0], k.split('|')[0]);
// símbolos das ligas -> data/ligas.json (nome na app -> URL)
const LMAP = { 'Liga Portugal': ['Portuguese Primeira Liga'], 'Liga Portugal 2': ['Portuguese Liga 2', 'Portuguese Segunda Liga'], 'Premier League': ['English Premier League'], 'Championship': ['English League Championship'], 'League One': ['English League 1'], 'Eredivisie': ['Dutch Eredivisie'], 'Süper Lig': ['Turkish Super Lig'], 'Pro League': ['Belgian Pro League', 'Belgian First Division A'], 'La Liga': ['Spanish La Liga'], 'Serie A': ['Italian Serie A'], 'Bundesliga': ['German Bundesliga'], 'Ligue 1': ['French Ligue 1'], 'Scottish Premiership': ['Scottish Premier League', 'Scottish Premiership'], 'Brasileirão': ['Brazilian Serie A'], 'Super League': ['Greek Super League'], 'Superliga': ['Danish Superliga'], 'Allsvenskan': ['Swedish Allsvenskan'], 'J1 League': ['Japanese J1 League'], 'Liga Profesional': ['Argentinian Primera Division'], 'Brasileirão Série B': ['Brazilian Serie B'], '2. Bundesliga': ['German 2. Bundesliga'], 'Serie B': ['Italian Serie B'], 'Ligue 2': ['French Ligue 2'], 'Segunda División': ['Spanish La Liga 2'], 'Ekstraklasa': ['Polish Ekstraklasa'], 'Liga MX': ['Mexican Primera League'], 'Eliteserien': ['Norwegian Eliteserien'], 'Premiership': ['Scottish Premier League', 'Scottish Premiership'], 'MLS': ['American Major League Soccer'], 'Primera División': ['Uruguayan Primera Division'], 'Liga Pro': ['Ecuadorian Serie A'] };
async function ligas() {
  const out = path.join(__dirname, '..', 'data', 'ligas.json'); const raw = {};
  for (const c of ['Portugal', 'England', 'Scotland', 'Netherlands', 'Belgium', 'Turkey', 'Spain', 'Italy', 'Germany', 'France', 'Brazil', 'Argentina', 'Greece', 'Denmark', 'Sweden', 'Japan']) {
    try { await new Promise((r) => setTimeout(r, 2200)); const r = await fetch('https://www.thesportsdb.com/api/v1/json/123/search_all_leagues.php?c=' + c + '&s=Soccer'); const j = await r.json(); for (const x of j.countries || []) { const u = x.strBadge || x.strLogo; if (u) raw[x.strLeague] = u + '/small'; } } catch (e) { console.log('liga ' + c + ' ' + e.message); }
  }
  const LID = { 'Liga Portugal': 4344, 'Premier League': 4328, 'Championship': 4329, 'Scottish Premiership': 4330, 'Bundesliga': 4331, 'Serie A': 4332, 'Ligue 1': 4334, 'La Liga': 4335, 'Super League': 4336, 'Eredivisie': 4337, 'Pro League': 4338, 'Süper Lig': 4339, 'Superliga': 4340, 'Allsvenskan': 4347, 'Brasileirão': 4351 };
  const porId = {};
  for (const [k, id] of Object.entries(LID)) { try { await new Promise((r) => setTimeout(r, 2300)); const r = await fetch('https://www.thesportsdb.com/api/v1/json/123/lookupleague.php?id=' + id); const j = await r.json(); const x = (j.leagues || [])[0]; if (x && x.strSport === 'Soccer' && (x.strBadge || x.strLogo)) { porId[k] = (x.strBadge || x.strLogo) + '/small'; console.log('liga id', id, '->', x.strLeague); } } catch (e) { console.log('liga id ' + id + ' ' + e.message); } }
  const m = { ...porId }; for (const [k, ns] of Object.entries(LMAP)) if (!m[k]) { const n = ns.find((x) => raw[x]); if (n) m[k] = raw[n]; }
  let antes = {}; try { antes = JSON.parse(fs.readFileSync(out, 'utf8')); } catch {}
  fs.writeFileSync(out, JSON.stringify({ ...m, ...Object.fromEntries(Object.entries(antes).filter(([k]) => k !== '_raw')), _raw: raw }));
  console.log(Object.keys(m).length + ' ligas ligadas; ' + Object.keys(raw).length + ' ligas no total');
}
for (const n of JSON.parse(fs.readFileSync(path.join(__dirname, 'emblemas-extra.json'), 'utf8'))) if (!eq.has(n)) eq.set(n, null);
(async () => {
  await ligas();
  for (const id of [4344, 4329, 4328, 4337, 4339, 4338, 4330, 4335, 4332, 4331, 4334, 4351, 4336, 4340, 4347]) {
    try { await new Promise((r) => setTimeout(r, 2300)); const r = await fetch('https://www.thesportsdb.com/api/v1/json/123/lookup_all_teams.php?id=' + id); const j = await r.json(); for (const x of j.teams || []) pool.push(x); console.log('liga', id, (j.teams || []).length, 'equipas'); } catch (e) { console.log('pool ' + id + ' ' + e.message); }
  }
  const falta = []; let n = 0;
  for (const [nome, pais] of eq) {
    if (mapa[nome]) continue;
    if (Date.now() - T0 > LIMITE) { falta.push(nome + ' (tempo)'); continue; }
    { const e = escolher(pool, nome, pais); if (e) { mapa[nome] = e.strBadge + '/small'; continue; } }
    const lento = async (u, o) => { for (let k = 0; k < 3; k++) { await new Promise((r) => setTimeout(r, 2300 + k * 10000)); const r = await fetch(u, o); if (r.status !== 429 && r.status < 500) return r; } return fetch(u, o); }; // a chave pública limita os pedidos
    try { const u = await procurar(nome, pais, lento); if (u) mapa[nome] = u; else falta.push(nome); } catch (e) { { falta.push(nome + ' (erro ' + e.message + ')'); console.log('erro', nome, e.message); }; }
    if (++n % 25 === 0) fs.writeFileSync(out, JSON.stringify(mapa));
  }
  fs.writeFileSync(out, JSON.stringify(mapa, null, 0));
  console.log(`${Object.keys(mapa).length} emblemas guardados em data/emblemas.json; sem emblema: ${falta.length}`);
  if (falta.length) console.log(falta.join('\n'));
})();
