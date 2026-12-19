// Unit tests for the wood treatment calculator and the home page product finder.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { woodMix, woodSolutionFrom, WOOD_DOSE, WOOD_RATE } from '../src/data/woodBorer.js';
import { finderAdvice, FINDER_PESTS, FINDER_PLACES, TERMITE_LINKS } from '../src/data/homeShop.js';

test('wood calculator follows the brochure dilution: 1 L product in 99 L water', () => {
  assert.equal(WOOD_DOSE.productPerHundred, 1);
  assert.deepEqual(woodMix(100), { productMl: 1000, waterMl: 99000 });
  assert.deepEqual(woodMix(10), { productMl: 100, waterMl: 9900 });
  assert.equal(woodSolutionFrom(1000), 100);
  assert.equal(woodSolutionFrom(250), 25);
  assert.equal(woodMix(0), null);
  assert.equal(woodMix(-5), null);
  assert.equal(woodMix('abc'), null);
  assert.equal(woodSolutionFrom(''), null);
  assert.ok(WOOD_RATE && WOOD_RATE.min > 0 && WOOD_RATE.max >= WOOD_RATE.min);
});

test('product finder sends each pest and place somewhere sensible', () => {
  for (const pest of FINDER_PESTS) {
    for (const place of FINDER_PLACES) {
      const a = finderAdvice(pest.key, place.key);
      assert.match(a.products, /^\/products\?/);
      assert.ok(a.shopLink.startsWith('/'));
      assert.ok(a.shopLabel);
    }
  }
  assert.equal(finderAdvice('woodborer', 'home').shopLink, '/wood-borer-treatment');
  assert.equal(finderAdvice('cockroach', 'wood').shopLink, '/wood-borer-treatment');
  assert.equal(finderAdvice('cockroach', 'home').shopLink, '/shop/pest/cockroach');
  assert.ok(finderAdvice('cockroach', 'home').tips.some((t) => t.to === '/book'));
  assert.ok(finderAdvice('termite', 'construction').tips.some((t) => t.to === '/services/anti-termite-piping'));
  assert.ok(finderAdvice('rodent', 'pco').tips.some((t) => t.to === '/pco-account'));
  assert.equal(new Set(TERMITE_LINKS.map((t) => t.slug)).size, TERMITE_LINKS.length);
});
