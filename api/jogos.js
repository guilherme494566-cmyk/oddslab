// Vercel Serverless Function: jogos das principais ligas (football-data.org, plano grátis)
// A chave fica na variável de ambiente FOOTBALL_DATA_KEY (nunca no site).
const LIGAS = {
  PPL: 'Liga Portugal', PL: 'Premier League', PD: 'La Liga', SA: 'Serie A', BL1: 'Bundesliga',
  FL1: 'Ligue 1', DED: 'Eredivisie', ELC: 'Championship', BSA: 'Brasileirão', CL: 'Liga dos Campeões',
  EC: 'Europeu', WC: 'Mundial',
};
const PAIS = { PPL: 'Portugal', PL: 'Inglaterra', PD: 'Espanha', SA: 'Itália', BL1: 'Alemanha', FL1: 'França', DED: 'Países Baixos', ELC: 'Inglaterra', BSA: 'Brasil', CL: 'Europa', EC: 'Europa', WC: 'Mundo' };
const ymd = (d) => d.toISOString().slice(0, 10);


// Fallback sem chave: resultados em direto do feed público da ESPN (cobre ligas que a football-data grátis não tem).
const ESPN = ['por.1','por.2','ned.1','ned.2','gre.1','tur.1','sco.1','sco.2','bel.1','sui.1','aut.1','den.1','nor.1','swe.1','bra.1','bra.2','usa.1','arg.1','mex.1','ger.2','ita.2','fra.2','esp.2','pol.1','cro.1','srb.1','rou.1','cze.1','eng.2','eng.3','uefa.champions','uefa.europa','uefa.europa.conf','eng.1','esp.1','ita.1','ger.1','fra.1'];
const ymd2 = (d) => d.toISOString().slice(0, 10).replace(/-/g, '');
const DIAG = { n: 0, ok: 0, falhas: [] };
async function espnJogos() {
  DIAG.n = 0; DIAG.ok = 0; DIAG.falhas = [];
  const h = new Date().getUTCHours(), ds = h < 5 ? ['', '?dates=' + ymd2(new Date(Date.now() - 864e5))] : [''];
  const get1 = async (slug, q) => {
    const ac = new AbortController(); const t = setTimeout(() => ac.abort(), 4500);
    try {
      const r = await fetch(`https://site.api.espn.com/apis/site/v2/sports/soccer/${slug}/scoreboard${q}`, { signal: ac.signal });
      if (!r.ok) { DIAG.falhas.push(slug + ':' + r.status); return []; }
      DIAG.ok++;
      const j = await r.json(); const lg = (j.leagues && j.leagues[0] && j.leagues[0].name) || slug;
      return (j.events || []).map((e) => {
        const c = e.competitions && e.competitions[0]; if (!c) return null;
        const h = (c.competitors || []).find((x) => x.homeAway === 'home'), a = (c.competitors || []).find((x) => x.homeAway === 'away'); if (!h || !a) return null;
        const st = e.status && e.status.type || {}, nm = String(st.name || ''), state = st.state;
        let estado = 'SCHEDULED';
        if (state === 'post' || /FULL_TIME|FINAL/.test(nm)) estado = 'FINISHED'; else if (/HALFTIME/.test(nm)) estado = 'PAUSED'; else if (state === 'in') estado = 'IN_PLAY';
        const mm = String((e.status && e.status.displayClock) || '').match(/(\d+)/);
        const gh = parseInt(h.score, 10), ga = parseInt(a.score, 10);
        return { id: 'e' + e.id, liga: lg, codigo: slug, inicio: e.date, estado, minuto: estado === 'IN_PLAY' && mm ? +mm[1] : null,
          casa: (h.team && (h.team.shortDisplayName || h.team.displayName)) || '', fora: (a.team && (a.team.shortDisplayName || a.team.displayName)) || '',
          golos: Number.isFinite(gh) && Number.isFinite(ga) && state !== 'pre' ? [gh, ga] : null };
      }).filter(Boolean);
    } catch (e) { DIAG.falhas.push(slug + ':' + (e && e.name || 'erro')); return []; } finally { clearTimeout(t); }
  };
  const get = async (slug) => (await Promise.all(ds.map((q) => get1(slug, q)))).flat();
  const all = await Promise.all(ESPN.map(get));
  const todos = all.flat(); DIAG.n = todos.length;
  return todos.filter((m) => m.estado !== 'SCHEDULED');
}

module.exports = async (req, res) => {
  const key = process.env.FOOTBALL_DATA_KEY;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  const de = new Date(Date.now() - 1 * 864e5), ate = new Date(Date.now() + 2 * 864e5);
  const fd = async () => {
    if (!key) return { erro: 'Falta a chave FOOTBALL_DATA_KEY na Vercel.', jogos: [] };
    try {
      const r = await fetch(`https://api.football-data.org/v4/matches?dateFrom=${ymd(de)}&dateTo=${ymd(ate)}`, { headers: { 'X-Auth-Token': String(key).trim() } });
      if (!r.ok) { let d = ''; try { const e = await r.json(); d = e.message || e.error || ''; } catch (_) {} return { erro: 'football-data respondeu ' + r.status + (d ? ': ' + d : ''), jogos: [] }; }
      const j = await r.json();
      return { jogos: (j.matches || []).filter((m) => LIGAS[m.competition && m.competition.code]).map((m) => ({
        id: m.id,
        liga: LIGAS[m.competition.code], codigo: m.competition.code, pais: PAIS[m.competition.code],
        inicio: m.utcDate, estado: m.status, minuto: m.minute || null, jornada: m.matchday || null,
        casa: (m.homeTeam && (m.homeTeam.shortName || m.homeTeam.name)) || 'A definir',
        fora: (m.awayTeam && (m.awayTeam.shortName || m.awayTeam.name)) || 'A definir',
        golos: m.score && m.score.fullTime && m.score.fullTime.home != null ? [m.score.fullTime.home, m.score.fullTime.away] : null,
      })) };
    } catch (e) { return { erro: 'Não foi possível contactar a football-data.org.', jogos: [] }; }
  };
  const [a, b] = await Promise.all([fd(), espnJogos().catch(() => [])]);
  // ESPN primeiro e football-data depois: no site, a football-data (mais certa) sobrepõe-se quando existe.
  const jogos = b.concat(a.jogos);
  if (!jogos.length && !DIAG.ok && a.erro) { res.statusCode = 502; return res.end(JSON.stringify({ erro: a.erro, espn: DIAG })); }
  res.setHeader('Cache-Control', 's-maxage=60, stale-while-revalidate=120');
  res.statusCode = 200;
  res.end(JSON.stringify({ atualizado: new Date().toISOString(), fonte: 'football-data.org + ESPN', fd: a.erro || 'ok', espn: DIAG, jogos }));
};
