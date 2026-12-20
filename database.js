const Database = require('better-sqlite3');
const path = require('path');

const DB_PATH = path.join(__dirname, 'data', 'orders.db');

let db;

function getDb() {
  if (!db) {
    db = new Database(DB_PATH);
    db.pragma('journal_mode = WAL');
    db.pragma('foreign_keys = ON');
    initSchema();
  }
  return db;
}

function initSchema() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_id TEXT UNIQUE NOT NULL,
      status TEXT DEFAULT 'new',
      
      -- Dane klienta
      customer_name TEXT NOT NULL,
      customer_email TEXT NOT NULL,
      customer_phone TEXT,
      
      -- Plik STL
      file_name TEXT NOT NULL,
      file_original_name TEXT NOT NULL,
      file_path TEXT NOT NULL,
      file_size_bytes INTEGER,
      
      -- Parametry wydruku
      model_volume_cm3 REAL,
      estimated_weight_g REAL,
      infill_percent INTEGER DEFAULT 20,
      material TEXT DEFAULT 'PLA',
      color TEXT DEFAULT 'Biały',
      layer_height REAL DEFAULT 0.2,
      notes TEXT,
      
      -- Wycena
      material_cost REAL,
      shipping_cost REAL,
      total_cost REAL,
      
      -- Płatność
      stripe_session_id TEXT,
      stripe_payment_intent TEXT,
      payment_status TEXT DEFAULT 'pending',
      
      -- Wysyłka InPost
      inpost_locker_id TEXT,
      inpost_locker_name TEXT,
      inpost_locker_address TEXT,
      
      -- Daty
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      paid_at DATETIME,
      printed_at DATETIME,
      shipped_at DATETIME
    );

    CREATE INDEX IF NOT EXISTS idx_orders_order_id ON orders(order_id);
    CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);
    CREATE INDEX IF NOT EXISTS idx_orders_created ON orders(created_at);
  `);
}

module.exports = { getDb };
