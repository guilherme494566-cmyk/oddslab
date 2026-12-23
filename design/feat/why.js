function whyBox(g, a) {
  try {
    const [h, w] = g.golosEsperados, T = h + w, e = g.estatisticas, r = g.revisao || {}, t = a.aposta, P = g.prob1x2 || [0, 0, 0];
    const L = D.ligas && D.ligas[g.pais + '|' + g.liga];
    let m = 0, A1 = null, B1 = null;
    if (L && L.tabela && L.tabela.length) { const R = rat(L.tabela); m = R.m; A1 = R.T.find((x) => x.t === g.casa) || null; B1 = R.T.find((x) => x.t === g.fora) || null; }
    const per = (v, j) => (j ? v / j : 0), pc = (v) => Math.round(v * 100);
    const dif = (v, full) => { if (!m) return ''; const d = Math.round((v / m - 1) * 100), z = full ? ' da média da liga' : ' da média'; return Math.abs(d) < 4 ? ` (em linha com a média${full ? ' da liga' : ''})` : d > 0 ? ` (${d}% acima${z})` : ` (${-d}% abaixo${z})`; };
    const L1 = [], add = (k, title, txt) => L1.push(`<li class="${k}"><b>${title}</b><span>${txt}</span></li>`);
    const own = (x) => (x === g.casa ? 0 : x === g.fora ? 1 : -1);
    /* 1. o argumento da própria aposta */
    let mm;
    if ((mm = /^(.+) ou empate$/.exec(t)) && own(mm[1]) >= 0) { const i = own(mm[1]), o = 1 - i; add('pos', 'Margem de segurança', `Cobre a vitória e o empate de ${esc(mm[1])}: ${pct(a.prob)} de probabilidade. Só perde se ${esc(o === 0 ? g.casa : g.fora)} ganhar (${pct(1 - a.prob)}).`); }
    else if ((mm = /^(.+) ou (.+)$/.exec(t)) && !/empate/.test(t)) add('pos', 'Margem de segurança', `Só perde se houver empate (${pct(P[1])}).`);
    else if (t.indexOf('Vitória ') === 0 && own(t.slice(8)) >= 0) { const i = own(t.slice(8)); add('pos', 'Favorito', `${esc(t.slice(8))} ganha em ${pct(P[i === 0 ? 0 : 2])} dos cenários, contra ${pct(P[1])} de empate e ${pct(P[i === 0 ? 2 : 0])} para o adversário.`); }
    else if ((mm = /^(.+) \(empate anula\)$/.exec(t)) && own(mm[1]) >= 0) { const i = own(mm[1]); add('pos', 'Dinheiro de volta no empate', `Se empatar, recebes o valor de volta (${pct(P[1])} de empate). Só perdes se ${esc(i === 0 ? g.fora : g.casa)} ganhar (${pct(P[i === 0 ? 2 : 0])}).`); }
    else if (/ marca$/.test(t) && own(t.replace(/ marca$/, '')) >= 0) { const i = own(t.replace(/ marca$/, '')), ex = [h, w][i], opp = e ? (i === 0 ? e.fora : e.casa) : null; add('pos', 'Vai marcar', `${esc(t.replace(/ marca$/, ''))} marca em ${pct(g.marca ? g.marca[i] : a.prob)} dos cenários, com ${n1(ex)} golos esperados${opp ? `. O adversário sofre ${n1(per(opp.ga, opp.j))} por jogo` : ''}.`); }
    else if ((mm = /^Mais de ([\d,]+) golos/.exec(t))) { const lim = parseFloat(mm[1].replace(',', '.')), need = Math.ceil(lim), dist = g.golosDist || []; const pOver = dist.length ? Math.min(1, dist.slice(need).reduce((s, x) => s + x, 0)) : a.prob; add('pos', `Golos: ${need} ou mais`, `Em ${pct(pOver)} dos cenários saem ${need} ou mais golos. O modelo espera ${n1(T)} golos no total.`); }
    else if (/^Ambas marcam: Sim/.test(t)) add('pos', 'As duas marcam', `${esc(g.casa)} marca em ${pct(g.marca ? g.marca[0] : 0)} dos cenários e ${esc(g.fora)} em ${pct(g.marca ? g.marca[1] : 0)}. Juntas, a probabilidade é ${pct(a.prob)}.`);
    else if (/canto/i.test(t) && g.cantos) add('pos', 'Cantos', `Cantos ganhos por jogo: ${esc(g.casa)} ${n1(g.cantos.casa)} e ${esc(g.fora)} ${n1(g.cantos.fora)}.`);
    else add('pos', 'Probabilidade', `O modelo dá ${pct(a.prob)} a esta aposta.`);
    /* 2. golos esperados */
    add('neu', 'Golos esperados', `${esc(g.casa)} ${n1(h)} e ${esc(g.fora)} ${n1(w)} (${n1(T)} no total${m ? `; a média da liga é ${n1(m * 2)} por jogo` : ''}).`);
    /* 3. ataque e defesa esta época */
    if (e && e.casa && e.fora) {
      [['casa', g.casa], ['fora', g.fora]].forEach(([k, nm]) => { const s = e[k], gf = per(s.gf, s.j), ga = per(s.ga, s.j); add(gf >= (m || 1.2) ? 'pos' : 'neu', esc(nm), `${s.j} jogos esta época: marca ${n1(gf)} golos por jogo${dif(gf, true)} e sofre ${n1(ga)}${dif(ga)}.${s.j < 8 ? ' Poucos jogos, a estimativa é menos firme.' : ''}`); });
      const tc = per(e.casa.gf + e.casa.ga, e.casa.j), tf = per(e.fora.gf + e.fora.ga, e.fora.j);
      add('neu', 'Média de golos nos jogos', `Nos jogos do ${esc(g.casa)} saem ${n1(tc)} golos em média, nos do ${esc(g.fora)} ${n1(tf)}.`);
    }
    if (A1 && B1) add('neu', 'Tabela', `${esc(g.casa)} está em ${A1.pos}.º e ${esc(g.fora)} em ${B1.pos}.º (${L.tabela.length} equipas). Ataque ${Math.round(A1.at * 100)} e ${Math.round(B1.at * 100)}, defesa ${Math.round(A1.df * 100)} e ${Math.round(B1.df * 100)} (100 é a média, e na defesa menos é melhor).`);
    /* 4. placares */
    if (g.placares && g.placares.length) add('neu', 'Resultados mais prováveis', g.placares.slice(0, 3).map((x) => `${esc(x.r)} (${pct(x.p)})`).join(', ') + '.');
    /* 5. odd da casa */
    if (a.oddReal && a.oddReal.v) { const ev = a.prob * a.oddReal.v - 1; add(ev >= 0 ? 'pos' : 'warn', 'Preço', ev >= 0 ? `A casa paga ${cu(a.oddReal.v)}, acima da odd justa de ${cu(1 / a.prob)}. Valor esperado de ${ev >= 0 ? '+' : ''}${pc(ev)}%.` : `A casa paga ${cu(a.oddReal.v)}, abaixo da odd justa de ${cu(1 / a.prob)}. Aqui o preço não compensa.`); }
    else add('neu', 'Preço', `Para compensar, a odd tem de ser ${cu(1 / a.prob)} ou mais.`);
    /* 6. forma recente, baixas e confiança (só o que está verificado) */
    if (r.forma) add('pos', 'Forma recente', esc(r.forma));
    else add('warn', 'Forma recente', 'Ainda não temos os últimos 5 jogos verificados. Os números acima são da época toda.');
    const bx = typeof r.baixas === 'string' ? r.baixas : Array.isArray(r.baixas) ? r.baixas.join('; ') : '';
    if (bx) add('neu', 'Baixas', esc(bx)); else if (!r.verificado) add('warn', 'Baixas', 'Por confirmar. Vê as notícias da equipa antes de apostar.');
    const notas = Array.isArray(r.notas) ? r.notas : r.notas ? [r.notas] : []; notas.slice(0, 2).forEach((n) => { if (!/Sem notícias/.test(n)) add('neu', 'Nota', esc(n)); });
    add(g.qualidade === 'alta' ? 'pos' : 'warn', 'Qualidade dos dados', g.qualidade === 'alta' ? 'Alta: tabela e estatísticas completas.' : 'Média: há menos informação do que num jogo de uma liga grande.');
    return `<div class="box card why"><h3>Porque é uma boa aposta</h3>
      <dl class="why-k"><div><dt>Probabilidade</dt><dd>${pct(a.prob)}</dd></div><div><dt>Odd mínima</dt><dd>${cu(1 / a.prob)}</dd></div><div><dt>Golos esperados</dt><dd>${n1(T)}</dd></div></dl>
      <ul class="why-l">${L1.join('')}</ul>
      <span class="src">Números da época e do nosso modelo. Estimativas, não certezas.</span></div>`;
  } catch (err) { return ''; }
}
