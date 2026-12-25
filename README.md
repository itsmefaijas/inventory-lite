# Inventory Lite

Simple **stock tracking** for a small shop or store room, in the browser. Keep an item list, record **stock in and out** with a reason, see **low-stock** items at a glance, know your **stock value**, and move data in and out with **CSV**.

**Live demo:** https://itsmefaijas.github.io/inventory-lite/

- Items with code, name, quantity, unit, reorder level and cost
- Stock movements are checked (you can't sell more than you have) and kept in a history log
- Low-stock rows are highlighted; totals for items, low stock and value
- CSV import (adds or updates by code) and export, with protection against spreadsheet formula injection
- Works offline; data stays in your browser

## Tests

```bash
node --test
```

## License

MIT © Faijas Thacharakkal
