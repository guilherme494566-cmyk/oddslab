// Regras de acesso partilhadas pelo publicador (tools/publicar.js) e pelo servidor (api/acesso.js).
const TZ = 'Europe/Lisbon';
const dia = (iso) => new Date(iso).toLocaleDateString('en-CA', { timeZone: TZ });
const T = (iso) => new Date(iso).getTime();
const pickOf = (g) => (g.apostas || []).find((a) => a.escolha) || (g.apostas || [])[0] || { prob: 0 };
const score = (g) => pickOf(g).prob * (g.qualidade === 'alta' ? 1 : 0.95) * (g.pais === 'Bolívia' ? 0.9 : 1);
const stub = (g) => ({ id: g.id, plano: g.plano, pais: g.pais, liga: g.liga, inicio: g.inicio, casa: g.casa, fora: g.fora, p: Math.round(pickOf(g).prob * 100) / 100, _lock: true });
const cincoTeaser = (c) => (c ? { data: c.data, n: (c.apostas || []).length || 5 } : null);
const mdTeaser = (m) => (m ? { data: m.data, prob: m.prob, oddJusta: m.oddJusta, n: (m.pernas || []).length || 3, inicio: (m.pernas || [])[0] && m.pernas[0].inicio } : null);
// Multiplas da app: 2 gratis (risco muito baixo e baixo), 2 PRO (medio e alto) e 1 ELITE (muito alto).
const planoMult = (m) => { const t = String((m && m.titulo) || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); return t.includes('muito alto') ? 'elite' : t.includes('baixo') ? 'free' : 'pro'; };
const mTeaser = (m) => ({ id: m.id, titulo: m.titulo, tema: m.tema, plano: planoMult(m), prob: m.prob, n: (m.pernas || []).length, inicio: (m.pernas || []).map((x) => x.inicio).sort()[0], _lock: true });
const multsPara = (full, nivel) => (full.multiplasApp || []).map((m) => { const pl = planoMult(m); const rank = { free: 0, pro: 1, elite: 2 }; return rank[pl] <= nivel ? { ...m, plano: pl } : mTeaser(m); });
const tmTeaser = (tm) => (tm ? { data: tm.data, prob: tm.prob, oddMinima: tm.oddMinima, inicio: tm.inicio, preco: tm.preco } : null);

// Escada (so PRO): o publico ve o progresso e os resultados passados; a tip do dia fica trancada.
const escadaPublica = (e) => (e ? { alvo: e.alvo, passo: e.passo, tentativa: e.tentativa, melhor: e.melhor, completas: e.completas, atualizado: e.atualizado, historico: (e.historico || []).slice(0, 15).map((h) => ({ data: h.data, jogo: h.jogo, aposta: h.aposta, resultado: h.resultado, placar: h.placar, tentativa: h.tentativa, passo: h.passo })), tip: e.tip ? { _lock: true, inicio: e.tip.inicio } : null } : null);
// Jogos grátis: os de plano "free" e as 3 apostas mais fortes de hoje (ou das próximas 72 h).
// Lista única de consenso do painel de agentes: [{id, aposta, score, votos, unanime}] por ordem. Quando existe, manda no ranking.
const rank = (full) => { const m = new Map(); (Array.isArray(full.consenso) ? full.consenso : []).forEach((c, i) => { if (c && c.id && !m.has(c.id)) m.set(c.id, i + 1); }); return m; };
function gratis(full, now) {
  const ids = new Set(full.jogos.filter((g) => g.plano === 'free').map((g) => g.id));
  const fut = full.jogos.filter((g) => !g.aviso && g.apostas && T(g.inicio) > now);
  const R = rank(full);
  if (R.size) fut.filter((g) => R.has(g.id)).sort((a, b) => R.get(a.id) - R.get(b.id)).slice(0, 3).forEach((g) => ids.add(g.id));
  const hoje = dia(new Date(now).toISOString());
  const tod = fut.filter((g) => dia(g.inicio) === hoje);
  const pool = tod.length >= 3 ? tod : fut.filter((g) => T(g.inicio) - now < 72 * 3600e3);
  if (!R.size) pool.slice().sort((a, b) => score(b) - score(a)).slice(0, 3).forEach((g) => ids.add(g.id));
  return ids;
}
// So expoe a posicao (e nunca a aposta nem os votos) dos jogos que o utilizador ja pode ver.
const consensoVisivel = (full, ok) => (Array.isArray(full.consenso) ? full.consenso.map((c, i) => ({ id: c.id, rank: i + 1 })).filter((c) => ok.has(c.id)) : []);
function base(full, now, podeVer) {
  const jogos = [], bloqueados = [];
  full.jogos.forEach((g) => { if (T(g.inicio) <= now || podeVer(g)) jogos.push(g); else bloqueados.push(stub(g)); });
  return { jogos, bloqueados };
}
function publico(full, now) {
  const free = gratis(full, now), { jogos, bloqueados } = base(full, now, (g) => free.has(g.id));
  const ten = full.tenis || {};
  return {
    atualizado: full.atualizado, publico: true, acesso: 'free', jogos, bloqueados,
    historico: full.historico || [], ligas: full.ligas || {}, cantos: full.cantos || {},
    tenis: { atualizado: ten.atualizado, metodo: ten.metodo, jogos: [], historico: ten.historico || [] },
    basquete: { atualizado: (full.basquete || {}).atualizado, jogos: [], historico: (full.basquete || {}).historico || [] },
    basqueteN: ((full.basquete || {}).jogos || []).filter((m) => T(m.inicio) > now - 3 * 3600e3).length,
    tenisN: (ten.jogos || []).filter((m) => T(m.inicio) > now - 3 * 3600e3).length,
    tipMaster: tmTeaser(full.tipMaster), multiplaDia: mdTeaser(full.multiplaDia), cincoDia: cincoTeaser(full.cincoDia), multiplaDia2: mdTeaser(full.multiplaDia2), multiplasApp: multsPara(full, 0), escada: escadaPublica(full.escada),
    consenso: consensoVisivel(full, new Set(jogos.map((g) => g.id))),
  };
}
function paraPlano(full, plano, now) {
  if (plano === 'elite' || plano === 'dono') return { ...full, acesso: plano, bloqueados: [] };
  if (plano === 'tm') return { ...publico(full, now), acesso: 'tm', tipMaster: full.tipMaster || null };
  // PRO: tudo menos os jogos ELITE e a Tip Master (as ferramentas, incluindo comparar odds, são PRO)
  const { jogos, bloqueados } = base(full, now, (g) => g.plano !== 'elite');
  const ok = new Set(jogos.map((g) => g.id));
  const mApp = multsPara(full, 1);
  const { valor, multiplas, multiplasPendentes, tipMaster, multiplaDia, multiplaDia2, ...rest } = full;
  const mDia = multiplaDia && (multiplaDia.pernas || []).every((p) => ok.has(p.jogo)) ? multiplaDia : mdTeaser(multiplaDia);
  const vOk = valor && { ...valor, itens: (valor.itens || []).filter((v) => ok.has(v.jogo) || !full.jogos.some((g) => g.id === v.jogo)) };
  const { consenso, ...rest2 } = rest;
  return { ...rest2, acesso: 'pro', jogos, bloqueados, multiplasApp: mApp, valor: vOk, tipMaster: tmTeaser(tipMaster), multiplaDia: mDia, multiplaDia2: multiplaDia2 ? (((multiplaDia2.pernas || []).every((p) => ok.has(p.jogo))) ? multiplaDia2 : mdTeaser(multiplaDia2)) : undefined, consenso: consensoVisivel(full, ok) };
}
module.exports = { publico, paraPlano, gratis };
