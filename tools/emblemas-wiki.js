// Completa data/emblemas.json e data/ligas.json com logótipos da Wikidata/Wikimedia Commons
// (só preenche o que falta). Corre no GitHub, que tem rede livre.
const fs = require('fs'), path = require('path');
const raiz = path.join(__dirname, '..');
const lerJSON = (f, d) => { try { return JSON.parse(fs.readFileSync(path.join(raiz, f), 'utf8')); } catch { return d; } };
const UA = { 'User-Agent': 'OddsLabBot/1.0 (https://oddslab-weld.vercel.app; emblemas)' };
const API = 'https://www.wikidata.org/w/api.php';
const esp = (ms) => new Promise((r) => setTimeout(r, ms));
const PAIS = { 'Portugal': ['Portugal', 'Portuguese'], 'Inglaterra': ['England', 'English'], 'Escócia': ['Scotland', 'Scottish'], 'Países Baixos': ['Netherlands', 'Dutch'], 'Espanha': ['Spain', 'Spanish'], 'Itália': ['Italy', 'Italian'], 'Alemanha': ['Germany', 'German'], 'França': ['France', 'French'], 'Bélgica': ['Belgium', 'Belgian'], 'Brasil': ['Brazil', 'Brazilian'], 'Japão': ['Japan', 'Japanese'], 'Suécia': ['Sweden', 'Swedish'], 'Argentina': ['Argentina', 'Argentine'], 'Colômbia': ['Colombia', 'Colombian'], 'Dinamarca': ['Denmark', 'Danish'], 'Grécia': ['Greece', 'Greek'], 'Turquia': ['Turkey', 'Turkish'], 'Finlândia': ['Finland', 'Finnish'], 'Peru': ['Peru', 'Peruvian'], 'Chile': ['Chile', 'Chilean'], 'Bolívia': ['Bolivia', 'Bolivian'], 'Equador': ['Ecuador', 'Ecuadorian'], 'Áustria': ['Austria', 'Austrian'], 'Suíça': ['Switzerland', 'Swiss'], 'Noruega': ['Norway', 'Norwegian'], 'Estónia': ['Estonia', 'Estonian'], 'Estados Unidos': ['United States', 'American'], 'EUA': ['United States', 'American'] };

async function get(params) {
  for (let k = 0; k < 3; k++) {
    try { const r = await fetch(API + '?' + new URLSearchParams({ format: 'json', origin: '*', ...params }), { headers: UA }); if (r.ok) return await r.json(); } catch {}
    await esp(2000 * (k + 1));
  }
  return null;
}
const ficheiro = (v) => 'https://commons.wikimedia.org/wiki/Special:FilePath/' + encodeURIComponent(String(v).replace(/ /g, '_')) + '?width=96';

const LOG = [];
const ALIASW = { 'Ajax': 'AFC Ajax', 'Augsburg': 'FC Augsburg', 'Brighton & Hove Albion': 'Brighton & Hove Albion F.C.', 'Feyenoord': 'Feyenoord', 'Groningen': 'FC Groningen', 'Heerenveen': 'SC Heerenveen', 'Monaco': 'AS Monaco FC', 'NEC': 'N.E.C. Nijmegen', 'Nottingham Forest': 'Nottingham Forest F.C.', 'Sassuolo': 'U.S. Sassuolo Calcio', 'Sint-Truiden': 'Sint-Truidense V.V.', 'Sparta Roterdão': 'Sparta Rotterdam', 'Telstar': 'SC Telstar', 'Twente': 'FC Twente', 'Utrecht': 'FC Utrecht', 'Willem II': 'Willem II', 'Wolves': 'Wolverhampton Wanderers F.C.', 'Urawa Reds': 'Urawa Red Diamonds', 'The Strongest': 'Club The Strongest', 'Águilas Doradas': 'Águilas Doradas Rionegro', 'Pasto': 'Deportivo Pasto', "O'Higgins": "O'Higgins F.C.", 'Banfield': 'Club Atlético Banfield', 'Fortuna Sittard': 'Fortuna Sittard', 'Colo-Colo': 'Colo-Colo', 'Kalamata': 'Kalamata F.C.', 'GAIS': 'GAIS' };
async function logo(termo0, pais, tipo) {
  const termo = ALIASW[termo0] || termo0;
  for (const lang of ['en', 'pt']) {
    const s = await get({ action: 'wbsearchentities', search: termo, language: lang, uselang: lang, type: 'item', limit: '10' });
    await esp(150);
    const cands = (s && s.search || []).filter((x) => tipo === 'liga' ? /football|soccer/i.test(x.description || '') && /league|liga|division|championship|cup/i.test((x.description || '') + ' ' + (x.label || '')) : /(football|soccer)/i.test(x.description || '') && /club|team|association/i.test(x.description || ''));
    LOG.push({ q: termo, lang, tipo, achados: (s && s.search || []).slice(0, 6).map((x) => x.label + ' | ' + (x.description || '')), aceites: cands.length });
    if (!cands.length) continue;
    const pw = PAIS[pais] || [];
    const ord = cands.map((c, i) => ({ c, p: (pw.some((w) => (c.description || '').includes(w)) ? 0 : 1) * 100 + i })).sort((a, b) => a.p - b.p);
    if (pais && pw.length && !ord.some((o) => o.p < 100) && cands.length > 1) { /* sem confirmação de país e ambíguo: tenta mesmo assim só o primeiro */ }
    for (const { c } of ord.slice(0, 3)) {
      const e = await get({ action: 'wbgetentities', ids: c.id, props: 'claims|sitelinks' });
      await esp(150);
      const cl = e && e.entities && e.entities[c.id] && e.entities[c.id].claims && e.entities[c.id].claims.P154;
      const v = cl && cl.find((x) => x.rank !== 'deprecated' && x.mainsnak && x.mainsnak.datavalue);
      LOG.push({ q: termo, id: c.id, p154: !!v });
      if (v) return ficheiro(v.mainsnak.datavalue.value);
      // sem P154: imagem principal da página da Wikipédia (o logótipo do clube), só se for svg/png
      const sl = e && e.entities && e.entities[c.id] && e.entities[c.id].sitelinks, tit = sl && ((sl.enwiki && sl.enwiki.title) || (sl.ptwiki && sl.ptwiki.title));
      if (tit && tipo !== 'liga') {
        const w = await fetch('https://' + (sl.enwiki ? 'en' : 'pt') + '.wikipedia.org/w/api.php?' + new URLSearchParams({ action: 'query', prop: 'pageimages', piprop: 'name', titles: tit, format: 'json', redirects: '1' }), { headers: UA }).then((r) => r.json()).catch(() => null);
        await esp(150);
        const pg = w && w.query && Object.values(w.query.pages || {})[0];
        if (pg && pg.pageimage && /\.(svg|png)$/i.test(pg.pageimage) && !/(stadium|estadio|estádio|map|flag)/i.test(pg.pageimage)) { LOG.push({ q: termo, wiki: pg.pageimage }); return ficheiro(pg.pageimage); }
      }
    }
  }
  return '';
}

(async () => {
  const html = fs.readFileSync(path.join(raiz, 'index.html'), 'utf8');
  const a = html.indexOf('id="app-data"'), s = html.indexOf('>', a) + 1, e = html.indexOf('</script>', s);
  const d = JSON.parse(html.slice(s, e));
  const nomes = new Map();
  const add = (n, p) => { if (n && !nomes.has(n)) nomes.set(n, p || ''); };
  for (const g of d.jogos || []) { add(g.casa, g.pais); add(g.fora, g.pais); }
  for (const [k, v] of Object.entries(d.ligas || {})) { const p = k.split('|')[0]; for (const r of v.tabela || []) add(r[0], p); }
  for (const h of d.historico || []) if (h.jogo && h.jogo.includes(' – ')) for (const n of h.jogo.split(' – ')) add(n, h.pais);
  for (const n of lerJSON('tools/emblemas-extra.json', [])) add(n, '');
  const f = path.join(raiz, 'data', 'emblemas.json'); const mapa = lerJSON('data/emblemas.json', {});
  let novos = 0, tent = 0; const T0 = Date.now();
  for (const [n, p] of nomes) {
    if (mapa[n]) continue; if (Date.now() - T0 > 25 * 60 * 1000) break; tent++;
    try { const u = await logo(n, p, 'clube'); if (u) { mapa[n] = u; novos++; } } catch (er) { console.log('erro', n, er.message); }
    if (tent % 20 === 0) fs.writeFileSync(f, JSON.stringify(mapa));
  }
  fs.writeFileSync(f, JSON.stringify(mapa));
  console.log('clubes: tentados', tent, 'novos', novos, 'total', Object.keys(mapa).length);
  const LI = { 'Liga Portugal': ['Primeira Liga', 'Portugal'], 'Liga Portugal 2': ['Liga Portugal 2', 'Portugal'], 'Premier League': ['Premier League', 'Inglaterra'], 'Championship': ['EFL Championship', 'Inglaterra'], 'Premiership': ['Scottish Premiership', 'Escócia'], 'Eredivisie': ['Eredivisie', 'Países Baixos'], 'Pro League': ['Belgian Pro League', 'Bélgica'], 'La Liga': ['La Liga', 'Espanha'], 'Serie A': ['Serie A', 'Itália'], 'Bundesliga': ['Bundesliga', 'Alemanha'], 'Ligue 1': ['Ligue 1', 'França'], 'Série A': ['Campeonato Brasileiro Série A', 'Brasil'], 'J1 League': ['J1 League', 'Japão'], 'Allsvenskan': ['Allsvenskan', 'Suécia'], 'Liga Profesional': ['Argentine Primera División', 'Argentina'], 'Liga BetPlay': ['Categoría Primera A', 'Colômbia'], 'Superliga': ['Danish Superliga', 'Dinamarca'], 'Super League': ['Super League Greece', 'Grécia'], 'Süper Lig': ['Süper Lig', 'Turquia'], 'Veikkausliiga': ['Veikkausliiga', 'Finlândia'], 'Scottish Premiership': ['Scottish Premiership', 'Escócia'] };
  const fl = path.join(raiz, 'data', 'ligas.json'); const lg = lerJSON('data/ligas.json', {}); let nl = 0;
  for (const [k, [q, p]] of Object.entries(LI)) { if (lg[k]) continue; try { const u = await logo(q, p, 'liga'); if (u) { lg[k] = u; nl++; } } catch (er) { console.log('erro liga', k, er.message); } }
  fs.writeFileSync(fl, JSON.stringify(lg));
  try { fs.writeFileSync(path.join(raiz, 'data', 'emblemas-log.json'), JSON.stringify(LOG.filter((x) => x.tipo === 'liga' || x.id || ALIASW[x.q] || true).slice(-400))); } catch {}
  console.log('ligas novas', nl, 'total', Object.keys(lg).filter((k) => k !== '_raw').length);
})();
