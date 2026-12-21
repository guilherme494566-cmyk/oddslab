const assert = require('assert'); const m = require('../tools/mercado.js');
const near = (a, b, e = 1e-4) => assert(Math.abs(a - b) < e, a + ' ≠ ' + b);
// Valores publicados na documentação do penaltyblog para odds [2.7, 2.3, 4.4]
const o = [2.7, 2.3, 4.4];
const mu = m.multiplicativo(o); [0.35873804, 0.42112726, 0.2201347].forEach((v, i) => near(mu.p[i], v)); near(mu.margem, 0.03242570633874986, 1e-9);
const sh = m.shin(o); [0.35934392, 0.42324385, 0.21741223].forEach((v, i) => near(sh.p[i], v)); near(sh.z, 0.016236442857291165, 1e-4);
near(m.potencia(o).p.reduce((s, x) => s + x, 0), 1, 1e-9);
near(m.shin([1.9, 1.9]).p[0], 0.5, 1e-6);
near(m.ev(0.7, 1.5), 0.05, 1e-12); assert(m.kelly(0.5, 1.5) === 0); near(m.kelly(0.7, 1.6), ((0.7 * 0.6 - 0.3) / 0.6) * 0.25, 1e-12);
near(m.clv(1.8, 1.6), 0.125, 1e-12); near(m.brier([[0.8, 1], [0.3, 0]]), 0.065, 1e-12);
assert.throws(() => m.shin([1, 2]));
console.log('mercado.js: todos os testes passaram');
