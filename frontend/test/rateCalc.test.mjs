import test from 'node:test';
import assert from 'node:assert/strict';
import { calcRate, areaUnit } from '../src/lib/rateCalc.js';

test('home price follows the rate list and big homes go to inspection', () => {
  assert.equal(calcRate({ group: 'home', key: 'bedbug', size: '2BHK' }).price, '₹2,500');
  assert.equal(calcRate({ group: 'home', key: 'ant', size: '1BHK' }).book, '/book?service=general-pest-control&for=ant');
  assert.match(calcRate({ group: 'home', key: 'general', size: 'Bigger' }).price, /inspection/);
});
test('area rates multiply out, and bad areas fall back to the rate', () => {
  assert.equal(calcRate({ group: 'termite', key: 'post', area: '1200' }).price, '₹8,400 – ₹10,800');
  assert.equal(calcRate({ group: 'termite', key: 'post', area: '-5' }).price, '₹7–9');
  assert.equal(calcRate({ group: 'business', key: 'general', area: '5000' }).price, '₹7,500');
  assert.equal(calcRate({ group: 'business', key: 'general', area: '300' }).price, '₹1,500');
  assert.equal(calcRate({ group: 'special', key: 'bird-net', area: '100' }).price, '₹1,800 – ₹3,000');
  assert.equal(areaUnit('special', 'bee-hive'), null);
});
test('AMC plans are priced per year', () => {
  assert.equal(calcRate({ group: 'amc', key: 'basic' }).price, '₹3,500 a year');
  assert.match(calcRate({ group: 'amc', key: 'basic' }).note, /3 scheduled visits a year\. Bed bugs not included/);
  assert.equal(calcRate({ group: 'amc', key: 'premium' }).price, '₹8,000 a year');
});
