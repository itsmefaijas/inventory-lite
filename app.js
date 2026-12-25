(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  function el(tag, text, cls) { var e = document.createElement(tag); if (text != null) e.textContent = text; if (cls) e.className = cls; return e; }
  var db; try { db = JSON.parse(localStorage.getItem('inv-lite')); } catch (_) {}
  if (!db || !db.items) db = { items: [{ sku: 'RICE5', name: 'Basmati rice 5 kg', qty: 12, unit: 'bag', reorder: 5, cost: 4.2 }, { sku: 'OIL1', name: 'Sunflower oil 1 L', qty: 4, unit: 'bottle', reorder: 6, cost: 0.95 }], log: [] };
  function save() { localStorage.setItem('inv-lite', JSON.stringify(db)); }
  function msg(t, bad) { $('mvMsg').textContent = t; $('mvMsg').className = bad ? 'error' : 'muted'; }
  function render() {
    var lowList = Stock.low(db), k = $('kpis'); k.innerHTML = '';
    [['Items', db.items.length], ['Low stock', lowList.length], ['Stock value', Stock.value(db).toFixed(3)], ['Movements', db.log.length]].forEach(function (x) { var d = el('div', x[0], 'kpi'); d.appendChild(el('b', String(x[1]))); k.appendChild(d); });
    var sel = $('mvItem'), cur = sel.value; sel.innerHTML = '';
    db.items.forEach(function (i) { var o = el('option', i.sku + ' · ' + i.name + ' (' + i.qty + ')'); o.value = i.sku; sel.appendChild(o); });
    if (cur) sel.value = cur;
    var q = $('find').value.trim().toLowerCase(), tb = $('items').tBodies[0]; tb.innerHTML = '';
    db.items.filter(function (i) { return !q || (i.sku + ' ' + i.name).toLowerCase().indexOf(q) !== -1; }).forEach(function (i) {
      var tr = el('tr', null, lowList.indexOf(i) !== -1 ? 'low' : '');
      [i.sku, i.name, String(i.qty), i.unit, i.reorder === '' ? '' : String(i.reorder), Number(i.cost).toFixed(3)].forEach(function (v) { tr.appendChild(el('td', v)); });
      var td = el('td'), b = el('button', 'Delete'); b.type = 'button';
      b.onclick = function () { if (window.confirm && !window.confirm('Delete ' + i.name + '?')) return; db.items.splice(db.items.indexOf(i), 1); save(); render(); };
      td.appendChild(b); tr.appendChild(td); tb.appendChild(tr);
    });
    var lb = $('log').tBodies[0]; lb.innerHTML = '';
    db.log.slice(-50).reverse().forEach(function (l) { var tr = el('tr'); [new Date(l.at).toLocaleString('en-GB'), l.sku, (l.change > 0 ? '+' : '') + l.change, l.reason, String(l.after)].forEach(function (v) { tr.appendChild(el('td', v)); }); lb.appendChild(tr); });
  }
  $('mvGo').onclick = function () {
    try { var it = Stock.move(db, $('mvItem').value, $('mvQty').value, $('mvReason').value); save(); msg('Saved. ' + it.name + ' now ' + it.qty + ' ' + it.unit + '.'); $('mvQty').value = ''; render(); }
    catch (e) { msg(e.message, true); }
  };
  $('nAdd').onclick = function () {
    try { Stock.upsert(db, { sku: $('nSku').value, name: $('nName').value, qty: $('nQty').value, unit: $('nUnit').value, reorder: $('nRe').value, cost: $('nCost').value }); ['nSku', 'nName', 'nQty', 'nUnit', 'nRe', 'nCost'].forEach(function (id) { $(id).value = ''; }); save(); render(); }
    catch (e) { msg(e.message, true); }
  };
  function dl(rows, name) { var a = el('a'); a.href = URL.createObjectURL(new Blob(['\uFEFF' + CSV.stringify(rows)], { type: 'text/csv' })); a.download = name; a.click(); }
  $('expItems').onclick = function () { dl([['sku', 'name', 'qty', 'unit', 'reorder', 'cost']].concat(db.items.map(function (i) { return [i.sku, i.name, i.qty, i.unit, i.reorder, i.cost]; })), 'items.csv'); };
  $('expLog').onclick = function () { dl([['at', 'sku', 'change', 'reason', 'after']].concat(db.log.map(function (l) { return [l.at, l.sku, l.change, l.reason, l.after]; })), 'stock-history.csv'); };
  $('imp').onchange = function () {
    var f = $('imp').files[0]; if (!f) return; var r = new FileReader();
    r.onload = function () { var res = Stock.importRows(db, CSV.objects(String(r.result))); save(); render(); msg('Imported: ' + res.added + ' new, ' + res.updated + ' updated' + (res.errors.length ? '. ' + res.errors.join('; ') : ''), res.errors.length > 0); };
    r.readAsText(f);
  };
  $('find').oninput = render;
  render();
})();
