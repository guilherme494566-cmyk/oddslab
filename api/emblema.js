// Emblema de um clube: GET /api/emblema?t=Nome&p=Pais  ->  {"url": "https://.../badge.png/small"}
// Vai buscar à TheSportsDB (chave pública gratuita) com nomes alternativos e filtro por país,
// e guarda a resposta 30 dias na rede da Vercel: cada clube só é pedido uma vez, seja qual for o número de visitantes.
const { procurar } = require('../tools/emblemas-lib.js');
module.exports = async (req, res) => {
  const t = String((req.query && req.query.t) || '').trim().slice(0, 60);
  const p = String((req.query && req.query.p) || '').trim().slice(0, 30);
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  if (!t) { res.statusCode = 400; return res.end('{"url":""}'); }
  try {
    const url = await procurar(t, p);
    res.setHeader('Cache-Control', url ? 'public, s-maxage=2592000, stale-while-revalidate=604800' : 'public, s-maxage=86400');
    res.statusCode = 200; return res.end(JSON.stringify({ url: url || '' }));
  } catch (e) {
    res.setHeader('Cache-Control', 'no-store');
    res.statusCode = 502; return res.end('{"url":""}');
  }
};
