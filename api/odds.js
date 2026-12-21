// Vercel Serverless Function: odds reais das casas (OddsPapi, plano grátis: 250 pedidos/mês).
// A chave fica na variável de ambiente ODDSPAPI_KEY (nunca no site, nunca devolvida).
// Fase 1 (diagnóstico): ?modo=conta | casas | torneios  — respostas em cache 24h para poupar quota.
const BASE = 'https://api.oddspapi.io/v4';
const PT = /(\.pt|portugal|betano|betclic|bwin|solverde|placard|lebull|retabet|esc ?online|casino)/i;
const LIGAS = /(liga portugal|league one|championship|copa del rey|ekstraklasa|super league|coppa italia|premier league|bundesliga|serie|ligue|segunda|brasil|mls|argentin|liga mx|fa cup|carabao|dfb|taça|conference|europa)/i;

module.exports = async (req, res) => {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  const key = String(process.env.ODDSPAPI_KEY || '').trim();
  if (!key) return res.status(200).end(JSON.stringify({ erro: 'Falta a chave ODDSPAPI_KEY na Vercel.' }));
  const modo = String((req.query && req.query.modo) || 'conta');
  const get = async (path, extra) => {
    const r = await fetch(`${BASE}${path}?${extra ? extra + '&' : ''}apiKey=${encodeURIComponent(key)}`);
    let j = null; try { j = await r.json(); } catch (_) {}
    return { status: r.status, j };
  };
  try {
    let out;
    if (modo === 'conta') {
      const { status, j } = await get('/account');
      // NUNCA devolver a resposta crua: traz a chave e o email da conta.
      const sub = (j && j.subscriptions && j.subscriptions[0]) || {};
      const slugs = Object.keys(sub.bookmakers || {});
      out = { status, plano: j && j.plan, pedidosFeitos: j && j.request_count, limite: j && j.request_limit,
        casasNoPlano: slugs.length, casasPT: slugs.filter((x) => /(\.pt|betclic|solverde|placard|betano$|bwin$)/i.test(x)) };
    } else if (modo === 'casas') {
      const { status, j } = await get('/bookmakers');
      const lista = Array.isArray(j) ? j : [];
      out = { status, total: lista.length, portuguesas: lista.filter((b) => PT.test(b.slug + ' ' + b.bookmakerName)).map((b) => ({ nome: b.bookmakerName, slug: b.slug })) };
      if (!Array.isArray(j)) out.resposta = j;
    } else if (modo === 'torneios') {
      const { status, j } = await get('/tournaments', 'sportId=10');
      const lista = Array.isArray(j) ? j : [];
      out = { status, total: lista.length, relevantes: lista.filter((t) => LIGAS.test(t.tournamentName + ' ' + t.categoryName)).map((t) => ({ id: t.tournamentId, nome: t.tournamentName, pais: t.categoryName, jogos: t.futureFixtures })) };
      if (!Array.isArray(j)) out.resposta = j;
    } else if (modo === 'teste') {
      // Teste: 1 fixture com odds da Betano PT e Bwin PT (3 pedidos no máximo).
      const t = String((req.query && req.query.torneio) || '238').replace(/\D/g, '');
      const d0 = new Date(), d1 = new Date(Date.now() + 3 * 864e5), ymd = (d) => d.toISOString().slice(0, 10) + 'T00:00:00Z';
      let f = await get('/fixtures', `tournamentId=${t}`);
      if (f.status === 404) { await new Promise((r) => setTimeout(r, 600)); f = await get('/fixtures', `tournamentId=${t}&from=${ymd(d0).slice(0, 10)}&to=${ymd(d1).slice(0, 10)}`); }
      const fl = Array.isArray(f.j) ? f.j : [];
      const fx = fl.find((x) => x.hasOdds) || fl[0];
      out = { fixtures: { status: f.status, total: fl.length, exemplo: fx ? { id: fx.fixtureId, jogo: fx.participant1Name + ' - ' + fx.participant2Name, inicio: fx.startTime, hasOdds: fx.hasOdds } : null } };
      if (!Array.isArray(f.j)) out.fixtures.resposta = f.j;
      if (fx) {
        await new Promise((r) => setTimeout(r, 600));
        const o = await get('/odds', `fixtureId=${fx.fixtureId}&bookmakers=${encodeURIComponent('betano.pt,bwin.pt')}`);
        out.odds = { status: o.status, casas: {} };
        const bo = (o.j && o.j.bookmakerOdds) || {};
        for (const slug of Object.keys(bo)) {
          const mk = (bo[slug] && bo[slug].markets) || {}; const res = {};
          for (const mid of Object.keys(mk)) {
            const oc = mk[mid].outcomes || {}; const row = {};
            for (const oid of Object.keys(oc)) { const pl = oc[oid].players && oc[oid].players['0']; if (pl && pl.active !== false) row[oid] = pl.price; }
            if (Object.keys(row).length) res[mid] = row;
          }
          out.odds.casas[slug] = { mercados: Object.keys(res).length, amostra: Object.fromEntries(Object.entries(res).slice(0, 60)) };
        }
        if (!o.j || !o.j.bookmakerOdds) out.odds.resposta = o.j;
      }
    } else if (modo === 'mercados') {
      const { status, j } = await get('/markets', 'sportId=10');
      const lista = Array.isArray(j) ? j : [];
      const txt = (m) => JSON.stringify(m).toLowerCase();
      out = { status, total: lista.length, exemplo: lista[0] || j,
        filtrados: lista.filter((m) => /doublechance|double chance/.test(txt(m)) || (/totals/.test(txt(m)) && /"(1\.5|2\.5)"|:(1\.5|2\.5)[,}]/.test(txt(m)))).slice(0, 40) };
    } else if (modo === 'procurar') {
      const q = String((req.query && req.query.q) || '').toLowerCase().slice(0, 40);
      const { status, j } = await get('/markets', 'sportId=10');
      const lista = Array.isArray(j) ? j : [];
      const lin = String((req.query && req.query.linha) || '').replace(/[^0-9.,]/g, '').split(',').filter(Boolean).map(Number);
      out = { status, q, mercados: lista.filter((m) => !m.playerProp && m.period === 'fulltime' && (String(m.marketName) + ' ' + m.marketType).toLowerCase().includes(q) && (!lin.length || lin.includes(Number(m.handicap)))).slice(0, 15).map((m) => ({ id: m.marketId, nome: m.marketName, tipo: m.marketType, linha: m.handicap, saidas: (m.outcomes || []).map((o) => o.outcomeId + '=' + o.outcomeName) })) };
    } else if (modo === 'dia') {
      // Odds reais para os jogos das próximas 36h. Máx. 5 torneios por pedido (limite da OddsPapi); 1 pedido por chamada (cache 3h). casa = betano.pt (PT) ou pinnacle (referência do mercado).
      const casa = /^[a-z0-9.]{3,20}$/.test(String(req.query.casa || '')) ? String(req.query.casa) : 'betano.pt';
      const ids = String(req.query.torneios || '238,17,8,23,35').replace(/[^0-9,]/g, '').split(',').filter(Boolean).slice(0, 5).join(',');
      const { status, j } = await get('/odds-by-tournaments', `bookmaker=${encodeURIComponent(casa)}&tournamentIds=${ids}`);
      const MK = { '101': 1, '104': 1, '108': 1, '1010': 1, '101902': 1 };
      const extra = String(req.query.mk || '').replace(/[^0-9,:|A-Za-z ]/g, '');
      const lim = Date.now() + 36 * 3600e3, lista = Array.isArray(j) ? j : [];
      const jogos = [];
      const R = require('../tools/redis.js'); const nomes = {};
      const cand = lista.filter((f) => { const t = Date.parse(f.startTime || ''); return t > Date.now() - 600e3 && t < lim; });
      const pids = [...new Set(cand.flatMap((f) => [f.participant1Id, f.participant2Id]))].filter(Boolean);
      try {
        if (R.ok() && pids.length) {
          const got = (await R.pipe([['HMGET', 'odds:eq'].concat(pids.map(String))]))[0] || [];
          pids.forEach((id, i) => { if (got[i]) nomes[id] = got[i]; });
          const falta = pids.filter((id) => !nomes[id]);
          if (falta.length) {
            const pj = await get('/participants', 'sportId=10');
            const m = pj.j && !Array.isArray(pj.j) ? pj.j : {};
            const cmd = ['HSET', 'odds:eq']; falta.forEach((id) => { if (m[id]) { nomes[id] = m[id]; cmd.push(String(id), m[id]); } });
            if (cmd.length > 2) await R.pipe([cmd]);
          }
        }
      } catch (_) {}
      for (const f of lista) {
        const t = Date.parse(f.startTime || f.trueStartTime || ''); if (!(t > Date.now() - 600e3 && t < lim)) continue;
        const bo = (f.bookmakerOdds || {})[casa] || {}; const mk = bo.markets || {}; const odds = {};
        const pick = (mid, ids3) => { const oc = (mk[mid] || {}).outcomes || {}; const r = {}; Object.keys(oc).forEach((oid) => { const p = oc[oid].players && oc[oid].players['0']; if (p && p.active !== false) r[oid] = p.price; }); return r; };
        for (const mid of Object.keys(mk)) { if (mid in MK || (extra && extra.split(',').includes(mid))) { const r = pick(mid); if (Object.keys(r).length) odds[mid] = r; } }
        if (Object.keys(odds).length) jogos.push({ id: f.fixtureId, jogo: (nomes[f.participant1Id] || '#' + f.participant1Id) + ' - ' + (nomes[f.participant2Id] || '#' + f.participant2Id), inicio: new Date(t).toISOString(), torneio: f.tournamentId, odds });
      }
      out = { status, casa, total: lista.length, mercados: { '101': '1=101 X=102 2=103', '104': 'Ambas marcam: Sim=104 Não=105', '108': 'Mais 1,5=108 Menos 1,5=109', '1010': 'Mais 2,5=1010 Menos 2,5=1011', '101902': '1X=101902 12=101903 2X=101904' }, jogos };
      if (!Array.isArray(j)) out.resposta = j;
    } else {
      return res.status(400).end(JSON.stringify({ erro: 'modo inválido' }));
    }
    res.setHeader('Cache-Control', out.status === 200 ? 'public, s-maxage=' + (modo === 'dia' ? 10800 : 3600) : 'no-store');
    res.status(200).end(JSON.stringify(out));
  } catch (e) {
    res.status(200).end(JSON.stringify({ erro: 'falha ao contactar a OddsPapi' }));
  }
};
