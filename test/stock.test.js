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
