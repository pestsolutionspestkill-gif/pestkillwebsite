// Unit tests for the header search box: Hindi and Hinglish words, colonies, small typos and the shop.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { searchSite } from '../src/lib/siteSearch.js';

const paths = (q) => searchSite(q).map((r) => r.path);

test('Hinglish and Hindi pest words find the service pages', () => {
  assert.ok(paths('deemak').includes('/termite-control'));
  assert.ok(paths('दीमक').includes('/termite-control'));
  assert.ok(paths('khatmal').includes('/bed-bug-treatment'));
  assert.ok(paths('chuha').includes('/rodent-control'));
  assert.ok(paths('kabutar jaali').includes('/services/bird-control'));
});

test('a colony name finds its Jaipur page', () => {
  assert.ok(paths('vaishali').includes('/pest-control/jaipur/vaishali-nagar'));
});

test('one wrong letter still matches', () => {
  assert.ok(paths('cockroch').includes('/cockroach-control'));
});

test('price words find the rate list', () => {
  assert.equal(paths('2bhk price')[0], '/pricing');
});

test('every search ends with a shop search for products', () => {
  const r = searchSite('Premise');
  assert.equal(r.at(-1).type, 'Shop');
  assert.equal(r.at(-1).path, '/shop?q=Premise');
});

test('an empty search returns nothing', () => {
  assert.deepEqual(searchSite('   '), []);
});
