# Inventory Lite

Simple **stock tracking** for a small shop or store room, in the browser. Keep an item list, record **stock in and out** with a reason, see **low-stock** items at a glance, know your **stock value**, and move data in and out with **CSV**.

**Live demo:** https://itsmefaijas.github.io/inventory-lite/

- Items with code, name, quantity, unit, reorder level and cost
- Stock movements are checked (you can't sell more than you have) and kept in a history log
- Low-stock rows are highlighted; totals for items, low stock and value
- **Selling price and profit**: selling value of all stock and the profit sitting on the shelves
- **Days of stock left** for each item, from the last 30 days of sales
- **What to order**: items at or below the reorder level with a suggested amount, grouped by supplier and copied as a WhatsApp message
- **Stock count**: type what you counted and the differences are saved as count corrections
- **Full backup and restore** of items and history as one file
- CSV import (adds or updates by code) and export, with protection against spreadsheet formula injection
- Works offline; data stays in your browser

## Tests

```bash
node --test
```

## License

MIT © Faijas · AutoTechServe
