const test = require('node:test');
const assert = require('node:assert/strict');
const S = require('../stock.js');
const CSV = require('../csv.js');
function db() { return { items: [{ sku: 'TEA', name: 'Tea bags', qty: 10, unit: 'box', reorder: 5, cost: 1.2 }, { sku: 'CUP', name: 'Cups', qty: 100, unit: 'pcs', reorder: '', cost: 0.02 }], log: [] }; }

test('stock in and out with log', () => {
  const d = db();
  S.move(d, 'TEA', -6, 'sold', '2027-01-01T10:00:00Z');
  assert.equal(d.items[0].qty, 4);
  assert.equal(d.log[0].after, 4);
  assert.throws(() => S.move(d, 'TEA', -5), /Not enough stock/);
  assert.throws(() => S.move(d, 'XXX', 1), /No item/);
  assert.throws(() => S.move(d, 'TEA', 0));
  S.move(d, 'TEA', 2.5);
  assert.equal(d.items[0].qty, 6.5);
});

test('low stock and value', () => {
  const d = db(); S.move(d, 'TEA', -5);
  assert.deepEqual(S.low(d).map(i => i.sku), ['TEA']);
  assert.equal(S.value(d), 8);
});

test('csv parse with quotes, commas, newlines and BOM', () => {
  const rows = CSV.parse('\uFEFFsku,name\r\nA1,"Rice, 5 kg"\nB2,"Say ""hi""\nthere"\n');
  assert.deepEqual(rows, [['sku', 'name'], ['A1', 'Rice, 5 kg'], ['B2', 'Say "hi"\nthere']]);
  assert.equal(CSV.stringify([['a,b', '=SUM(1)', 'x']]), '"a,b",\'=SUM(1),x');
});

test('import rows', () => {
  const d = db();
  const r = S.importRows(d, CSV.objects('SKU,Name,Qty,Unit,Reorder,Cost\nTEA,Tea bags,20,box,5,1.1\nOIL,Oil,3,bottle,2,0.9\n,No code,1,,,'));
  assert.deepEqual([r.added, r.updated, r.errors.length], [1, 1, 1]);
  assert.equal(d.items.find(i => i.sku === 'TEA').qty, 20);
});

test('retail value and profit use items with a price', () => {
  const d = db(); S.upsert(d, { sku: 'TEA', name: 'Tea bags', qty: 10, unit: 'box', reorder: 5, cost: 1.2, price: 2 });
  assert.deepEqual(S.retail(d), { value: 20, profit: 8 });
});

test('usage, days left and reorder suggestions', () => {
  const d = db(); const now = '2027-01-31T12:00:00Z';
  for (let k = 1; k <= 6; k++) S.move(d, 'CUP', -10, 'sold', `2027-01-${String(k * 4).padStart(2, '0')}T10:00:00Z`);
  const u = S.usage(d, 'CUP', now, 30);
  assert.equal(u.perDay, 2); assert.equal(u.daysLeft, 20);
  d.items[0].supplier = 'Al Noor Trading'; S.move(d, 'TEA', -6, 'sold', '2027-01-30T10:00:00Z');
  const list = S.reorderList(d, now);
  assert.equal(list.length, 1); assert.equal(list[0].sku, 'TEA'); assert.equal(list[0].order, 6); // up to 10 from 4
  assert.equal(S.orderText(list), 'Order for Al Noor Trading:\n- Tea bags (TEA): 6 box');
});

test('stocktake logs corrections only where counts differ', () => {
  const d = db();
  const ch = S.stocktake(d, { TEA: '8', CUP: '100', NOPE: '3', BAD: 'x' }, '2027-01-01T00:00:00Z');
  assert.deepEqual(ch, [{ sku: 'TEA', diff: -2 }]);
  assert.equal(d.log.length, 1); assert.equal(d.log[0].reason, 'count correction');
});
