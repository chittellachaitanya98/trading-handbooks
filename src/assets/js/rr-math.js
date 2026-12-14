'use strict';

function breakeven(r) {
  return 100 / (1 + r);
}

function fmtPct(n) {
  return Math.abs(n - Math.round(n)) < 0.05 ? Math.round(n) + '%' : n.toFixed(1) + '%';
}

function rewardWidth(r) {
  return Math.min(44 * r, 260);
}

function readout(r) {
  return 'At 1:' + r + ', the breakeven win rate before fees is ' + fmtPct(breakeven(r)) + '.';
}

// Classic script for local file URLs, CommonJS for Node 20+.
if (typeof window !== 'undefined') window.RRMath = { breakeven, fmtPct, rewardWidth, readout };
if (typeof module !== 'undefined') module.exports = { breakeven, fmtPct, rewardWidth, readout };
