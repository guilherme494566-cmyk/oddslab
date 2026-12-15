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
    } else {
      return res.status(400).end(JSON.stringify({ erro: 'modo inválido' }));
    }
    res.setHeader('Cache-Control', out.status === 200 ? 'public, s-maxage=3600' : 'no-store');
    res.status(200).end(JSON.stringify(out));
  } catch (e) {
    res.status(200).end(JSON.stringify({ erro: 'falha ao contactar a OddsPapi' }));
  }
};
