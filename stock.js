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
    var clean = { sku: String(item.sku).trim(), name: String(item.name || '').trim(), qty: round(Number(item.qty) || 0), unit: String(item.unit || 'pcs').trim(), reorder: item.reorder === '' || item.reorder == null ? '' : Number(item.reorder), cost: Number(item.cost) || 0,
      price: item.price === '' || item.price == null ? '' : Number(item.price) || 0, supplier: String(item.supplier || '').trim() };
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

  /** Selling value of all stock and the profit in it, for items that have a price. */
  function retail(db) {
    var v = 0, c = 0;
    db.items.forEach(function (i) { if (i.price !== '' && i.price != null) { v += Number(i.price) * i.qty; c += Number(i.cost || 0) * i.qty; } });
    return { value: round(v), profit: round(v - c) };
  }

  /** Average daily use from 'sold' and 'damaged' movements in the last `days` days, and days of stock left. */
  function usage(db, sku, now, days) {
    days = days || 30; now = now ? new Date(now) : new Date();
    var from = now.getTime() - days * 86400000, out = 0;
    db.log.forEach(function (l) { if (l.sku === sku && l.change < 0 && (l.reason === 'sold' || l.reason === 'damaged') && new Date(l.at).getTime() >= from) out += -l.change; });
    var it = db.items.filter(function (i) { return i.sku === sku; })[0], perDay = out / days;
    return { perDay: round(perDay), daysLeft: it && perDay > 0 ? Math.floor(it.qty / perDay) : null };
  }

  /**
   * Items to order: everything at or below its reorder level.
   * Suggested quantity brings stock up to twice the reorder level (or 30 days of use, if that is more).
   */
  function reorderList(db, now) {
    return low(db).map(function (i) {
      var u = usage(db, i.sku, now, 30), target = Math.max(Number(i.reorder) * 2, Math.ceil(u.perDay * 30));
      var qty = Math.max(1, Math.ceil(target - i.qty));
      return { sku: i.sku, name: i.name, unit: i.unit, have: i.qty, order: qty, supplier: i.supplier || '', cost: round(qty * (Number(i.cost) || 0)) };
    });
  }

  /** Order text per supplier, ready to paste into WhatsApp. */
  function orderText(list) {
    var by = {};
    list.forEach(function (r) { var k = r.supplier || 'Supplier'; (by[k] = by[k] || []).push(r); });
    return Object.keys(by).map(function (k) {
      return 'Order for ' + k + ':\n' + by[k].map(function (r) { return '- ' + r.name + ' (' + r.sku + '): ' + r.order + ' ' + r.unit; }).join('\n');
    }).join('\n\n');
  }

  /** Stock count: set each counted item to the counted quantity and log the difference. */
  function stocktake(db, counts, at) {
    var changed = [];
    Object.keys(counts).forEach(function (sku) {
      var v = counts[sku]; if (v === '' || v == null) return;
      var it = db.items.filter(function (i) { return i.sku === sku; })[0], n = Number(v);
      if (!it || !isFinite(n) || n < 0) return;
      var diff = round(n - it.qty);
      if (diff !== 0) { it.qty = round(n); db.log.push({ at: at || new Date().toISOString(), sku: sku, change: diff, reason: 'count correction', after: it.qty }); changed.push({ sku: sku, diff: diff }); }
    });
    return changed;
  }

  return { move: move, low: low, value: value, upsert: upsert, importRows: importRows, retail: retail, usage: usage, reorderList: reorderList, orderText: orderText, stocktake: stocktake };
});
