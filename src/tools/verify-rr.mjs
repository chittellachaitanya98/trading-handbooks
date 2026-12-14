import assert from 'node:assert/strict';
import { breakeven, fmtPct, rewardWidth, readout } from '../assets/js/rr-math.js';

for (const [r, width, expected] of [
  [1, 44,  'At 1:1, the breakeven win rate before fees is 50%.'],
  [2, 88,  'At 1:2, the breakeven win rate before fees is 33.3%.'],
  [3, 132, 'At 1:3, the breakeven win rate before fees is 25%.'],
  [5, 220, 'At 1:5, the breakeven win rate before fees is 16.7%.'],
]) {
  assert.equal(breakeven(r), 100 / (1 + r));
  assert.equal(rewardWidth(r), width);
  assert.equal(readout(r), expected);
}
assert.equal(rewardWidth(6), 260);
assert.equal(fmtPct(24.96), '25%');
assert.equal(fmtPct(25.06), '25.1%');
console.log('All four R:R readouts, widths and rounding checks passed.');
