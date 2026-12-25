/* Stock logic. Browser: window.Stock. Node: require('./stock.js'). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Stock = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  function round(x) { return Math.round(x * 1000) / 1000; }
  /** db: { items: [{ sku, name, qty, unit, reorder, cost }], log: [] } */
  function move(db, sku, change, reason, at) {
    var it = db.items.filter(function (i) { return i.sku === sku; })[0];
    if (!it) throw new Error('No item with code ' + sku);
    change = Number(change);
    if (!isFinite(change) || change === 0) throw new Error('Enter a quantity');
    if (it.qty + change < 0) throw new Error('Not enough stock: only ' + it.qty + ' ' + (it.unit || '') + ' left');
    it.qty = round(it.qty + change);
    db.log.push({ at: at || new Date().toISOString(), sku: sku, change: change, reason: reason || (change > 0 ? 'in' : 'out'), after: it.qty });
    return it;
  }
  function low(db) { return db.items.filter(function (i) { return i.reorder != null && i.reorder !== '' && i.qty <= Number(i.reorder); }); }
  function value(db) { return round(db.items.reduce(function (a, i) { return a + (Number(i.cost) || 0) * (Number(i.qty) || 0); }, 0)); }
  function upsert(db, item) {
    if (!item.sku) throw new Error('Each item needs a code (SKU)');
    var it = db.items.filter(function (i) { return i.sku === item.sku; })[0];
    var clean = { sku: String(item.sku).trim(), name: String(item.name || '').trim(), qty: round(Number(item.qty) || 0), unit: String(item.unit || 'pcs').trim(), reorder: item.reorder === '' || item.reorder == null ? '' : Number(item.reorder), cost: Number(item.cost) || 0 };
    if (it) Object.assign(it, clean); else db.items.push(clean);
    return clean;
  }
  /** Import rows from CSV objects; returns { added, updated, errors } */
  function importRows(db, rows) {
    var res = { added: 0, updated: 0, errors: [] };
    rows.forEach(function (r, n) {
      try { var existed = db.items.some(function (i) { return i.sku === r.sku; }); upsert(db, r); existed ? res.updated++ : res.added++; }
      catch (e) { res.errors.push('Row ' + (n + 2) + ': ' + e.message); }
    });
    return res;
  }
  return { move: move, low: low, value: value, upsert: upsert, importRows: importRows };
});
