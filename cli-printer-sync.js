#!/usr/bin/env node
/**
 * CLI Tool do automatycznego pobierania zamówień na drukarkę 3D
 * Użycie:
 *   node cli-printer-sync.js --download-all     (Pobiera wszystkie opłacone zamówienia)
 *   node cli-printer-sync.js --order DRK-...   (Pobiera konkretne zamówienie)
 *   node cli-printer-sync.js --watch           (Ciągłe nasłuchiwanie nowych zamówień)
 */

require('dotenv').config();
const fs = require('fs');
const path = require('path');
const { getDb } = require('./database');

const OUTPUT_DIR = process.env.PRINTER_WATCH_FOLDER || path.join(__dirname, 'data', 'printer_queue');

if (!fs.existsSync(OUTPUT_DIR)) {
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
}

const args = process.argv.slice(2);
const db = getDb();

function exportOrder(order) {
  if (!order.file_path || !fs.existsSync(order.file_path)) {
    console.error(`❌ Plik dla zamówienia ${order.order_id} nie istnieje!`);
    return false;
  }

  // Tworzymy czytelną nazwę dla operatora drukarki
  const sanitizedName = order.file_original_name.replace(/[^a-zA-Z0-9._-]/g, '_');
  const targetName = `${order.order_id}_${order.material}_${order.infill_percent}pct_${order.color}_${sanitizedName}`;
  const targetPath = path.join(OUTPUT_DIR, targetName);

  fs.copyFileSync(order.file_path, targetPath);

  // Tworzymy też plik .txt ze specyfikacją zlecenia
  const infoFile = path.join(OUTPUT_DIR, `${order.order_id}_SPECYFIKACJA.txt`);
  const infoContent = `
========================================
ZLECENIE WYDRUKU 3D: ${order.order_id}
========================================
Klient:        ${order.customer_name} (${order.customer_email})
Telefon:       ${order.customer_phone || 'Brak'}
Paczkomat:     ${order.inpost_locker_name} - ${order.inpost_locker_address}
----------------------------------------
Plik modelu:   ${order.file_original_name}
Materiał:      ${order.material}
Kolor:         ${order.color}
Wypełnienie:   ${order.infill_percent}%
Wysokość warstwy: ${order.layer_height} mm
Waga szacowana:   ${order.estimated_weight_g?.toFixed(1)} g
Uwagi klienta: ${order.notes || 'Brak'}
----------------------------------------
Status płatności: ${order.payment_status}
Kwota:         ${order.total_cost?.toFixed(2)} zł
Data:          ${order.created_at}
========================================
`.trim();

  fs.writeFileSync(infoFile, infoContent, 'utf-8');

  // Zaktualizuj status w bazie
  db.prepare("UPDATE orders SET status = 'printing', printed_at = CURRENT_TIMESTAMP WHERE order_id = ?")
    .run(order.order_id);

  console.log(`✅ [${order.order_id}] Zapisano model i specyfikację:`);
  console.log(`   📁 Model: ${targetPath}`);
  console.log(`   📄 Info:  ${infoFile}`);
  return true;
}

if (args.includes('--order')) {
  const orderId = args[args.indexOf('--order') + 1];
  const order = db.prepare('SELECT * FROM orders WHERE order_id = ?').get(orderId);
  if (!order) {
    console.error(`❌ Zamówienie ${orderId} nie znalezione.`);
    process.exit(1);
  }
  exportOrder(order);
  process.exit(0);
}

if (args.includes('--download-all') || args.length === 0) {
  const orders = db.prepare("SELECT * FROM orders WHERE status IN ('new', 'paid')").all();
  console.log(`\n🔍 Znaleziono ${orders.length} zamówień do przygotowania...`);
  orders.forEach(exportOrder);
  console.log(`\n🎉 Gotowe! Wszystkie pliki znajdują się w:\n   ${OUTPUT_DIR}\n`);
}

if (args.includes('--watch')) {
  console.log(`👀 Nasłuchiwanie nowych zamówień... (Folder: ${OUTPUT_DIR})`);
  setInterval(() => {
    const newOrders = db.prepare("SELECT * FROM orders WHERE status = 'paid'").all();
    if (newOrders.length > 0) {
      console.log(`\n🔔 Nowe opłacone zamówienia: ${newOrders.length}`);
      newOrders.forEach(exportOrder);
    }
  }, 5000);
}
