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
      let teste = null;
      if (b.teste) { try { const r = await W.enviar(await vapid(), sub, { title: 'Avisos ativados ✅', body: 'Vais saber quando saírem as apostas, a Múltipla do dia e a Escada.', url: '/?app=1', tag: 'boas-vindas' }, { ttl: 600 }); teste = r.ok; await R.pipe([['HSET', 'cfg', 'pushTeste', JSON.stringify({ quando: new Date().toISOString(), status: r.status, ok: r.ok, host: new URL(sub.endpoint).hostname })]]); } catch (e) { teste = false; try { await R.pipe([['HSET', 'cfg', 'pushTeste', JSON.stringify({ quando: new Date().toISOString(), erro: String(e && e.message || e).slice(0, 120) })]]); } catch {} } }
      return send(res, 200, { ok: true, plano: pl.plano, teste });
    }
    if (q.acao === 'del') {
      if (req.method !== 'POST') return send(res, 405, { erro: 'Usa POST.' });
      const b = await body(req); if (b.endpoint) await R.pipe([['HDEL', 'push:subs', id(String(b.endpoint))]]);
      return send(res, 200, { ok: true });
    }
    if (q.acao === 'cron' || q.acao === 'ciclo') {
      // Ciclo de avisos (corre de 15 em 15 min, idempotente). Eventos: apostas do dia, Múltipla do dia, Escada,
      // lembrete ~1 h antes de cada jogo com escolha (máx. 5 por dia) e resumo de resultados ao fim do dia.
      // Silêncio entre as 22:00 e as 08:00 (Lisboa).
      const cf = await CFG.load(); A._setPK(cf.pk);
      const full = A._dados(), hoje = R.dia(), agora = Date.now();
      const hora = Number(new Date(agora).toLocaleString('en-GB', { timeZone: 'Europe/Lisbon', hour: '2-digit', hour12: false })) % 24;
      const feito = {};
      const lock = async (k, ttl) => { const [l] = await R.pipe([['SET', k, String(agora), 'NX', 'EX', String(ttl || 3 * 86400)]]); return l === 'OK'; };
      if (R.dia(new Date(full.atualizado).getTime()) !== hoje) return send(res, 200, { estado: 'dados-antigos' });
      const fut = (full.jogos || []).filter((g) => !g.aviso && g.apostas && new Date(g.inicio).getTime() > agora);
      const livre = hora >= 8 && hora < 22;
      const livres = gratis(full, agora);
      const pickOf = (g) => (g.apostas || []).find((a) => a.escolha);
      const vê = (s, g) => { const p = efetivo(s); return p === 'elite' || livres.has(g.id) || (p === 'pro' && g.plano !== 'elite'); };
      // 1) apostas do dia (só a partir das 08:00; o primeiro envio do dia trava os seguintes)
      if (livre && fut.length && await lock('push:dia:' + hoje)) {
        const nFree = livres.size, nPro = fut.filter((g) => g.plano !== 'elite').length, nAll = fut.length;
        const ont = new Date(agora - 864e5).toLocaleDateString('pt-PT', { timeZone: 'Europe/Lisbon', day: '2-digit', month: '2-digit' }).replace(/\s/g, '');
        const hy = (full.historico || []).filter((h) => (h.tipo || 'escolha') === 'escolha' && !h.teste && h.data === ont && (h.resultado === 'won' || h.resultado === 'lost'));
        const ganhas = hy.filter((h) => h.resultado === 'won').length, ontem = hy.length >= 3 ? `Ontem: ${ganhas} em ${hy.length} apostas certas. ` : '';
        const dia = Math.floor(agora / 864e5);
        const V = [
          (n, free) => ({ title: 'Já saíram as apostas de hoje 🎯', body: ontem + (free ? `Vê as ${n} apostas grátis antes dos jogos começarem.` : `${n} apostas do dia à tua espera.`) }),
          (n, free) => ({ title: 'As apostas de hoje já cá estão', body: ontem + (free ? `${n} escolhas grátis, com a análise completa.` : `${n} apostas analisadas, prontas a ver.`) }),
          (n, free) => ({ title: 'Hoje há jogo, e há números 📊', body: ontem + (free ? `As ${n} apostas grátis de hoje já estão publicadas.` : `Já podes ver as ${n} apostas de hoje.`) }),
          (n, free) => ({ title: 'Já temos o que apostar hoje 🔎', body: ontem + (free ? `${n} apostas grátis com análise completa.` : `${n} apostas escolhidas pelos números.`) }),
          (n, free) => ({ title: 'ODDSLAB: apostas de hoje no ar ⚽', body: ontem + (free ? `As ${n} grátis do dia já podem ser vistas.` : `${n} apostas do dia já estão publicadas.`) }),
          (n, free) => ({ title: 'Novas apostas na ODDSLAB', body: ontem + (free ? `Abre a app e vê as ${n} apostas grátis do dia.` : `${n} apostas novas. Abre e escolhe as tuas.`) }),
        ];
        const msgPor = (s) => { const p = efetivo(s), free = p === 'free', n = free ? nFree : p === 'elite' ? nAll : nPro, m = V[dia % V.length](n, free); return { ...m, url: '/?app=1', tag: 'apostas-' + hoje }; };
        feito.apostas = await disparar(await todos(), msgPor);
      }
      // 2) Múltipla do dia (PRO), assim que existir com as pernas completas
      const md = full.multiplaDia && full.multiplaDia.data === hoje && Array.isArray(full.multiplaDia.pernas) && full.multiplaDia.pernas.length >= 2 ? full.multiplaDia : null;
      if (livre && md && new Date(md.pernas[0].inicio).getTime() > agora && await lock('push:md:' + hoje)) {
        feito.multipla = await disparar((await todos()).filter((s) => efetivo(s) !== 'free'), () => ({ title: 'A Múltipla do dia está pronta 🔥', body: `${md.pernas.length} jogos, probabilidade ${Math.round((md.prob || 0) * 100)}%. Exclusivo PRO.`, url: '/?app=1', tag: 'md-' + hoje }));
      }
      // 2b) As 5 apostas do dia (PRO)
      const cd = full.cincoDia && full.cincoDia.data === hoje && Array.isArray(full.cincoDia.apostas) && full.cincoDia.apostas.length >= 3 ? full.cincoDia : null;
      if (livre && cd && cd.apostas.some((x) => new Date(x.inicio).getTime() > agora) && await lock('push:cinco:' + hoje)) {
        feito.cinco = await disparar((await todos()).filter((s) => efetivo(s) !== 'free'), () => ({ title: 'As ' + cd.apostas.length + ' apostas do dia estão prontas', body: 'Odds reais entre 1,30 e 1,70, escolhidas depois de várias verificações. Exclusivo PRO.', url: '/?app=1', tag: 'cinco-' + hoje }));
      }
      // 2c) Lembrete ~1 h antes de cada uma das apostas do dia (só PRO): jogo e aposta
      const cincoIds = new Set(cd ? cd.apostas.map((x) => String(x.jogo)) : []);
      if (cd && livre) {
        const L5 = [];
        for (const x of cd.apostas) {
          const m = (new Date(x.inicio).getTime() - agora) / 6e4;
          if (!(m >= 35 && m <= 80)) continue;
          if (!(await lock('push:cl:' + hoje + ':' + x.jogo, 2 * 86400))) continue;
          const mins = Math.max(5, Math.round(m / 5) * 5), od = x.oddReal ? ' · odd ' + String(x.oddReal).replace('.', ',') : '';
          L5.push({ jogo: x.texto, ...(await disparar((await todos()).filter((s) => efetivo(s) !== 'free'), () => ({ title: `Daqui a ${mins} min: ${x.texto}`, body: `${x.aposta}${od}. Hora de a colocar. Exclusivo PRO.`, url: '/?app=1', tag: 'cl-' + x.jogo }))) });
        }
        if (L5.length) feito.lembretesCinco = L5;
      }
      // 3) Escada (PRO)
      const esc = full.escada, tip = esc && esc.atualizado === hoje && esc.tip && !esc.tip._lock && esc.tip.aposta ? esc.tip : null;
      if (livre && tip && new Date(tip.inicio).getTime() > agora && await lock('push:esc:' + hoje)) {
        feito.escada = await disparar((await todos()).filter((s) => efetivo(s) !== 'free'), () => ({ title: 'A tip da Escada já saiu 🪜', body: `${tip.jogo}: ${tip.aposta}${tip.oddMinima ? ' (odd mínima ' + String(tip.oddMinima).replace('.', ',') + ')' : ''}. Passo ${(esc.passo || 0) + 1} de ${esc.alvo || 10}. Exclusivo PRO.`, url: '/?app=1', tag: 'esc-' + hoje }));
      }
      // 3b) Lembrete da Escada ~1 h antes do jogo (só PRO)
      if (tip && hora >= 8 && hora < 22) {
        const m = (new Date(tip.inicio).getTime() - agora) / 6e4;
        if (m >= 35 && m <= 80 && await lock('push:escl:' + hoje, 2 * 86400)) {
          feito.escadaLembrete = await disparar((await todos()).filter((s) => efetivo(s) !== 'free'), () => ({ title: `Escada: ${tip.jogo} daqui a ${Math.max(5, Math.round(m / 5) * 5)} min 🪜`, body: `${tip.aposta}. Exclusivo PRO.`, url: '/?app=1', tag: 'escl-' + hoje }));
        }
      }
      // 4) Lembretes ~1 h antes (jogos com escolha; máx. 2 por ciclo e 5 por dia)
      if (livre || hora >= 8) {
        const prox = fut.filter((g) => { const m = (new Date(g.inicio).getTime() - agora) / 6e4; return m >= 35 && m <= 80 && pickOf(g); }).sort((a, b) => new Date(a.inicio) - new Date(b.inicio)).slice(0, 2);
        const L = [];
        for (const g of prox) {
          if (hora >= 22 || hora < 8) break;
          const [n] = await R.pipe([['GET', 'push:lemn:' + hoje]]);
          if (Number(n || 0) >= 5) break;
          const alvo = (await todos()).filter((s) => vê(s, g) && (!cincoIds.has(String(g.id)) || efetivo(s) === 'free'));
          if (!alvo.length || !(await lock('push:lem:' + g.id, 2 * 86400))) continue;
          await R.pipe([['INCR', 'push:lemn:' + hoje], ['EXPIRE', 'push:lemn:' + hoje, String(2 * 86400)]]);
          const a = pickOf(g), mins = Math.max(5, Math.round((new Date(g.inicio).getTime() - agora) / 6e4 / 5) * 5);
          L.push({ jogo: g.casa + ' – ' + g.fora, ...(await disparar(alvo, () => ({ title: `Daqui a ${mins} min: ${g.casa} – ${g.fora}`, body: `Escolha: ${a.aposta} (${Math.round(a.prob * 100)}%). Abre para ver a análise.`, url: '/?app=1', tag: 'lem-' + g.id }))) });
        }
        if (L.length) feito.lembretes = L;
      }
      // 5) Resumo de resultados (21:00–22:00), quando já há 2 ou mais apostas do dia liquidadas
      if (hora === 21) {
        const hj = new Date(agora).toLocaleDateString('pt-PT', { timeZone: 'Europe/Lisbon', day: '2-digit', month: '2-digit' }).replace(/\s/g, '');
        const hs = (full.historico || []).filter((h) => (h.tipo || 'escolha') === 'escolha' && !h.teste && h.data === hj && (h.resultado === 'won' || h.resultado === 'lost'));
        if (hs.length >= 2 && await lock('push:res:' + hoje)) {
          const g = hs.filter((h) => h.resultado === 'won').length;
          feito.resultados = await disparar(await todos(), () => ({ title: `Resultados de hoje: ${g} em ${hs.length} certas`, body: 'Vê o detalhe de cada aposta no histórico. Estimativas, não certezas.', url: '/?app=1', tag: 'res-' + hoje }));
        }
      }
      if (Object.keys(feito).length) await R.pipe([['HSET', 'cfg', 'pushUlt', JSON.stringify({ dia: hoje, hora, ...feito })]]);
      return send(res, 200, { estado: Object.keys(feito).length ? 'enviado' : 'nada', hora, ...feito });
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
      const [u] = await R.pipe([['HGET', 'cfg', 'pushUlt']]); const [pt] = await R.pipe([['HGET', 'cfg', 'pushTeste']]); return send(res, 200, { ...c, ultimo: u ? JSON.parse(u) : null, teste: pt ? JSON.parse(pt) : null });
    }
    return send(res, 400, { erro: 'Ação inválida.' });
  } catch (e) { return send(res, 500, { erro: 'Erro no servidor.' }); }
};
