// Label doses (Dec 2026): the IS 6313 dilution used when a termite product has no brochure record.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { is6313Ml } from '../src/db.js';

test('IS 6313 dilution for Chlorpyrifos concentrates only', () => {
  assert.equal(is6313Ml('Chlorpyriphos 20% EC', 'EC'), 50);
  assert.equal(is6313Ml('Chlorpyrifos 50% EC', 'EC'), 20);
  assert.equal(is6313Ml('Imidacloprid 30.5% SC', 'SC'), null);
  assert.equal(is6313Ml('Chlorpyrifos 10% GR', 'GR'), null);
});
