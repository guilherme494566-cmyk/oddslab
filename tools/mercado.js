'use strict';
/* Matemática de mercado sem dependências (Node/browser).
 * Remoção da margem das casas: multiplicativo, potência e Shin (1992/93);
 * EV, aposta de Kelly fracionada e CLV. Métodos descritos na literatura
 * e verificados contra os exemplos publicados do projeto penaltyblog (MIT,
 * https://github.com/martineastwood/penaltyblog). Código próprio. */
const soma = (a) => a.reduce((s, x) => s + x, 0);
const inv = (odds) => { if (!odds.length || odds.some((o) => !(o > 1))) throw new Error('odds inválidas'); return odds.map((o) => 1 / o); };

function multiplicativo(odds) { const q = inv(odds), s = soma(q); return { p: q.map((x) => x / s), margem: s - 1, metodo: 'multiplicativo' }; }

function potencia(odds) { // p_i = q_i^k, com k tal que soma = 1
  const q = inv(odds), s = soma(q); let lo = 1, hi = 20;
  if (s <= 1) return { p: q.slice(), margem: s - 1, metodo: 'potencia', k: 1 };
  for (let i = 0; i < 200; i++) { const k = (lo + hi) / 2; if (soma(q.map((x) => x ** k)) > 1) lo = k; else hi = k; }
  const k = (lo + hi) / 2; return { p: q.map((x) => x ** k), margem: s - 1, metodo: 'potencia', k };
}

function shin(odds) { // Shin: corrige o viés favorito-outsider
  const q = inv(odds), s = soma(q), n = q.length;
  const f = (z) => q.map((x) => (Math.sqrt(z * z + 4 * (1 - z) * x * x / s) - z) / (2 * (1 - z)));
  if (n < 2 || s <= 1) return { p: q.map((x) => x / s), margem: s - 1, metodo: 'shin', z: 0 };
  let lo = 0, hi = 0.4;
  for (let i = 0; i < 200; i++) { const z = (lo + hi) / 2; if (soma(f(z)) > 1) lo = z; else hi = z; }
  const z = (lo + hi) / 2, p = f(z), t = soma(p); return { p: p.map((x) => x / t), margem: s - 1, metodo: 'shin', z };
}

const ev = (prob, odd) => prob * odd - 1;
const kelly = (prob, odd, frac = 0.25) => { const b = odd - 1; const k = (prob * b - (1 - prob)) / b; return Math.max(0, k) * frac; };
/** CLV: >0 quando a odd que apanhaste é maior que a odd de fecho. */
const clv = (oddApanhada, oddFecho) => oddApanhada / oddFecho - 1;
/** Pontuação de Brier de um conjunto de (prob, resultado 0/1). */
const brier = (ps) => ps.length ? soma(ps.map(([p, y]) => (p - y) ** 2)) / ps.length : null;
/** Probabilidade implícita sem margem de um resultado dentro de um mercado (lista de odds), pelo método escolhido. */
function semMargem(odds, i, metodo = 'shin') { return ({ multiplicativo, potencia, shin }[metodo] || shin)(odds).p[i]; }

module.exports = { multiplicativo, potencia, shin, ev, kelly, clv, brier, semMargem };
