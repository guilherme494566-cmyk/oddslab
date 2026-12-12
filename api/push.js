// Notificações push da ODDSLAB.
// GET  /api/push?acao=chave            -> chave pública VAPID (a privada fica só na base de dados)
// POST /api/push?acao=sub  {sub, c?}   -> regista o aparelho (c = código do plano, opcional)
// POST /api/push?acao=del  {endpoint}  -> remove o aparelho
// GET  /api/push?acao=cron             -> envia UMA vez por dia "saíram as apostas" (idempotente: pode ser chamado por qualquer um)
// POST /api/push?acao=enviar {senha, titulo, texto, url, plano}  -> envio manual, só o dono
const crypto = require('crypto');
const R = require('../tools/redis.js');
const CFG = require('../tools/config.js');
const W = require('../tools/webpush.js');
const A = require('./acesso.js');
const { gratis } = require('../tools/subconjunto.js');
const HOSTS = [/(^|\.)fcm\.googleapis\.com$/, /(^|\.)push\.services\.mozilla\.com$/, /(^|\.)push\.apple\.com$/, /(^|\.)notify\.windows\.com$/, /(^|\.)android\.googleapis\.com$/];
const send = (res, c, o) => { res.statusCode = c; res.setHeader('Content-Type', 'application/json; charset=utf-8'); res.setHeader('Cache-Control', 'no-store'); res.end(JSON.stringify(o)); };
async function body(req) { if (req.body) return typeof req.body === 'string' ? JSON.parse(req.body) : req.body; let s = ''; for await (const c of req) { s += c; if (s.length > 20000) break; } return s ? JSON.parse(s) : {}; }
const id = (endpoint) => crypto.createHash('sha256').update(endpoint).digest('hex').slice(0, 32);
const okEndpoint = (e) => { try { const u = new URL(e); return u.protocol === 'https:' && HOSTS.some((r) => r.test(u.hostname)); } catch { return false; } };

async function vapid() {
  const [v] = await R.pipe([['HGET', 'cfg', 'vapid']]);
  if (v) return JSON.parse(v);
  const n = W.novaChaveVapid();
  await R.pipe([['HSETNX', 'cfg', 'vapid', JSON.stringify(n)]]);
  const [v2] = await R.pipe([['HGET', 'cfg', 'vapid']]); return JSON.parse(v2);
}
async function planoDe(c) {
  if (!c) return { plano: 'free', exp: 0 };
  try { const cf = await CFG.load(); A._setPK(cf.pk); const v = A._check(c); if (!v.erro && (v.plano === 'pro' || v.plano === 'elite' || v.plano === 'dono')) return { plano: v.plano === 'dono' ? 'elite' : v.plano, exp: v.expira }; } catch {}
  return { plano: 'free', exp: 0 };
}
async function todos() { const [h] = await R.pipe([['HGETALL', 'push:subs']]); const o = R.hobj(h), L = []; Object.keys(o).forEach((k) => { try { L.push({ k, ...JSON.parse(o[k]) }); } catch {} }); return L; }
async function disparar(lista, msgPor) {
  const V = await vapid(); let ok = 0, falhou = 0; const mortos = [];
  for (let i = 0; i < lista.length; i += 20) {
    await Promise.all(lista.slice(i, i + 20).map(async (s) => {
      try { const r = await W.enviar(V, s.sub, msgPor(s)); if (r.ok) ok++; else { falhou++; if (r.status === 404 || r.status === 410) mortos.push(s.k); } } catch { falhou++; }
    }));
  }
  if (mortos.length) await R.pipe([['HDEL', 'push:subs', ...mortos]]);
  return { enviados: ok, falhados: falhou, removidos: mortos.length };
}
const efetivo = (s) => (s.plano !== 'free' && s.exp > Date.now() ? s.plano : 'free');

module.exports = async (req, res) => {
  try {
    const q = req.query || Object.fromEntries(new URL(req.url, 'http://x').searchParams);
    if (!R.ok()) return send(res, 503, { erro: 'Avisos ainda não estão ativos.' });
    if (q.acao === 'chave') return send(res, 200, { chave: W.chavePublica(await vapid()) });
    if (q.acao === 'sub') {
      if (req.method !== 'POST') return send(res, 405, { erro: 'Usa POST.' });
      const b = await body(req), sub = b.sub || {};
      if (!okEndpoint(sub.endpoint) || !sub.keys || !sub.keys.p256dh || !sub.keys.auth) return send(res, 400, { erro: 'Subscrição inválida.' });
      const pl = await planoDe(String(b.c || ''));
      await R.pipe([['HSET', 'push:subs', id(sub.endpoint), JSON.stringify({ sub: { endpoint: sub.endpoint, keys: { p256dh: String(sub.keys.p256dh), auth: String(sub.keys.auth) } }, plano: pl.plano, exp: pl.exp, criado: Date.now() })]]);
      return send(res, 200, { ok: true, plano: pl.plano });
    }
    if (q.acao === 'del') {
      if (req.method !== 'POST') return send(res, 405, { erro: 'Usa POST.' });
      const b = await body(req); if (b.endpoint) await R.pipe([['HDEL', 'push:subs', id(String(b.endpoint))]]);
      return send(res, 200, { ok: true });
    }
    if (q.acao === 'cron') {
      const cf = await CFG.load(); A._setPK(cf.pk);
      const full = A._dados(), hoje = R.dia(), agora = Date.now();
      if (R.dia(new Date(full.atualizado).getTime()) !== hoje) return send(res, 200, { estado: 'dados-antigos' });
      const fut = (full.jogos || []).filter((g) => !g.aviso && g.apostas && new Date(g.inicio).getTime() > agora);
      if (!fut.length) return send(res, 200, { estado: 'sem-jogos' });
      const [lock] = await R.pipe([['SET', 'push:dia:' + hoje, String(agora), 'NX', 'EX', String(3 * 86400)]]);
      if (lock !== 'OK') return send(res, 200, { estado: 'ja-enviado' });
      const nFree = gratis(full, agora).size, nPro = fut.filter((g) => g.plano !== 'elite').length, nAll = fut.length;
      const tip = full.escada && full.escada.tip && !full.escada.tip._lock;
      const msgPor = (s) => { const p = efetivo(s); return { title: 'Saíram as apostas de hoje', body: p === 'free' ? `Já podes ver as ${nFree} apostas grátis do dia.` : `${p === 'elite' ? nAll : nPro} apostas do dia${tip ? ' · A tip da Escada já saiu' : ''}.`, url: '/?app=1', tag: 'apostas-' + hoje }; };
      const r = await disparar(await todos(), msgPor);
      await R.pipe([['HSET', 'cfg', 'pushUlt', JSON.stringify({ dia: hoje, ...r })]]);
      return send(res, 200, { estado: 'enviado', ...r });
    }
    if (q.acao === 'enviar') {
      if (req.method !== 'POST') return send(res, 405, { erro: 'Usa POST.' });
      const b = await body(req);
      let ok = await CFG.checkAdmin(b.senha);
      if (!ok && b.dono) { try { A._setPK((await CFG.load()).pk); const v = A._check(b.dono); ok = !v.erro && v.plano === 'dono'; } catch {} }
      if (!ok) { await new Promise((r) => setTimeout(r, 800)); return send(res, 401, { erro: 'Palavra-passe errada.' }); }
      const titulo = String(b.titulo || '').slice(0, 60), texto = String(b.texto || '').slice(0, 140);
      if (!titulo || !texto) return send(res, 400, { erro: 'Falta título ou texto.' });
      const so = b.plano === 'pro' ? 'pro' : 'todos', L = (await todos()).filter((s) => so === 'todos' || efetivo(s) !== 'free');
      const url = /^\/[^/]/.test(String(b.url || '')) || b.url === '/' ? b.url : '/?app=1';
      const r = await disparar(L, () => ({ title: titulo, body: texto, url, tag: 'manual' }));
      return send(res, 200, { estado: 'enviado', alvo: L.length, ...r });
    }
    if (q.acao === 'estado') {
      const L = await todos(), c = { total: L.length, pro: L.filter((s) => efetivo(s) !== 'free').length };
      const [u] = await R.pipe([['HGET', 'cfg', 'pushUlt']]); return send(res, 200, { ...c, ultimo: u ? JSON.parse(u) : null });
    }
    return send(res, 400, { erro: 'Ação inválida.' });
  } catch (e) { return send(res, 500, { erro: 'Erro no servidor.' }); }
};
