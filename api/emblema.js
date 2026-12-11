// Emblema de um clube: GET /api/emblema?t=Nome  ->  {"url": "https://.../badge.png/small"}
// Vai buscar à TheSportsDB (chave pública gratuita) e guarda a resposta 30 dias na rede da Vercel,
// por isso cada clube só é pedido uma vez, qualquer que seja o número de visitantes.
module.exports = async (req, res) => {
  const t = String((req.query && req.query.t) || '').trim().slice(0, 60);
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  if (!t) { res.statusCode = 400; return res.end('{"url":""}'); }
  try {
    const r = await fetch('https://www.thesportsdb.com/api/v1/json/3/searchteams.php?t=' + encodeURIComponent(t), { headers: { accept: 'application/json' } });
    if (!r.ok) throw new Error('http ' + r.status);
    const j = await r.json();
    const lista = (j && j.teams) || [];
    const eq = lista.find((x) => x.strSport === 'Soccer' && x.strBadge) || null;
    const url = eq ? eq.strBadge + '/small' : '';
    res.setHeader('Cache-Control', url ? 'public, s-maxage=2592000, stale-while-revalidate=604800' : 'public, s-maxage=86400');
    res.statusCode = 200; return res.end(JSON.stringify({ url }));
  } catch (e) {
    res.setHeader('Cache-Control', 'no-store');
    res.statusCode = 502; return res.end('{"url":""}');
  }
};
