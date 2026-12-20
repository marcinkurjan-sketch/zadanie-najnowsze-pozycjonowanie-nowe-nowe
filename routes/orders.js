const express = require('express');
const multer = require('multer');
const path = require('path');
const { v4: uuidv4 } = require('uuid');
const { getDb } = require('../database');

const router = express.Router();

// Konfiguracja multer do uploadu plików STL
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, path.join(__dirname, '..', 'public', 'uploads'));
  },
  filename: (req, file, cb) => {
    const uniqueName = `${Date.now()}-${uuidv4()}${path.extname(file.originalname)}`;
    cb(null, uniqueName);
  }
});

const fileFilter = (req, file, cb) => {
  const allowedExtensions = ['.stl', '.obj', '.3mf', '.step', '.stp', '.iges', '.igs'];
  const ext = path.extname(file.originalname).toLowerCase();
  if (allowedExtensions.includes(ext)) {
    cb(null, true);
  } else {
    cb(new Error(`Niedozwolony format pliku. Dozwolone: ${allowedExtensions.join(', ')}`), false);
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 100 * 1024 * 1024 } // max 100MB
});

// POST /api/orders - Utwórz nowe zamówienie
router.post('/', upload.single('model'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'Plik modelu 3D jest wymagany' });
    }

    const {
      customer_name,
      customer_email,
      customer_phone,
      model_volume_cm3,
      estimated_weight_g,
      infill_percent,
      material,
      color,
      layer_height,
      notes,
      material_cost,
      shipping_cost,
      total_cost,
      inpost_locker_id,
      inpost_locker_name,
      inpost_locker_address
    } = req.body;

    // Walidacja wymaganych pól
    if (!customer_name || !customer_email) {
      return res.status(400).json({ error: 'Imię i email są wymagane' });
    }

    if (!inpost_locker_id) {
      return res.status(400).json({ error: 'Wybór paczkomatu InPost jest wymagany' });
    }

    const orderId = `DRK-${Date.now().toString(36).toUpperCase()}-${uuidv4().slice(0, 4).toUpperCase()}`;

    const db = getDb();
    const stmt = db.prepare(`
      INSERT INTO orders (
        order_id, customer_name, customer_email, customer_phone,
        file_name, file_original_name, file_path, file_size_bytes,
        model_volume_cm3, estimated_weight_g, infill_percent, material, color, layer_height, notes,
        material_cost, shipping_cost, total_cost,
        inpost_locker_id, inpost_locker_name, inpost_locker_address
      ) VALUES (
        ?, ?, ?, ?,
        ?, ?, ?, ?,
        ?, ?, ?, ?, ?, ?, ?,
        ?, ?, ?,
        ?, ?, ?
      )
    `);

    const result = stmt.run(
      orderId,
      customer_name, customer_email, customer_phone || null,
      req.file.filename, req.file.originalname, req.file.path, req.file.size,
      parseFloat(model_volume_cm3) || 0,
      parseFloat(estimated_weight_g) || 0,
      parseInt(infill_percent) || 20,
      material || 'PLA',
      color || 'Biały',
      parseFloat(layer_height) || 0.2,
      notes || null,
      parseFloat(material_cost) || 0,
      parseFloat(shipping_cost) || 16,
      parseFloat(total_cost) || 0,
      inpost_locker_id,
      inpost_locker_name || '',
      inpost_locker_address || ''
    );

    res.status(201).json({
      success: true,
      orderId,
      dbId: result.lastInsertRowid,
      message: 'Zamówienie zostało utworzone'
    });

  } catch (error) {
    console.error('Błąd tworzenia zamówienia:', error);
    res.status(500).json({ error: 'Wystąpił błąd podczas tworzenia zamówienia' });
  }
});

// GET /api/orders/:orderId - Pobierz szczegóły zamówienia
router.get('/:orderId', (req, res) => {
  try {
    const db = getDb();
    const order = db.prepare('SELECT * FROM orders WHERE order_id = ?').get(req.params.orderId);
    
    if (!order) {
      return res.status(404).json({ error: 'Zamówienie nie znalezione' });
    }

    res.json(order);
  } catch (error) {
    console.error('Błąd pobierania zamówienia:', error);
    res.status(500).json({ error: 'Wystąpił błąd' });
  }
});

// GET /api/orders/:orderId/status - Status zamówienia (publiczny)
router.get('/:orderId/status', (req, res) => {
  try {
    const db = getDb();
    const order = db.prepare(
      'SELECT order_id, status, payment_status, created_at, paid_at, printed_at, shipped_at FROM orders WHERE order_id = ?'
    ).get(req.params.orderId);
    
    if (!order) {
      return res.status(404).json({ error: 'Zamówienie nie znalezione' });
    }

    res.json(order);
  } catch (error) {
    res.status(500).json({ error: 'Wystąpił błąd' });
  }
});

module.exports = router;
