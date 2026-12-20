const express = require('express');
const path = require('path');
const fs = require('fs');
const { getDb } = require('../database');

const router = express.Router();

// Middleware: proste uwierzytelnienie admina
function requireAdmin(req, res, next) {
  // Sprawdź sesję
  if (req.session && req.session.isAdmin) {
    return next();
  }
  
  // Sprawdź nagłówek Authorization (dla API)
  const authHeader = req.headers.authorization;
  if (authHeader) {
    const token = authHeader.replace('Bearer ', '');
    if (token === process.env.ADMIN_PASSWORD) {
      return next();
    }
  }

  return res.status(401).json({ error: 'Wymagane logowanie' });
}

// POST /api/admin/login
router.post('/login', (req, res) => {
  const { password } = req.body;
  
  if (password === process.env.ADMIN_PASSWORD) {
    req.session.isAdmin = true;
    res.json({ success: true });
  } else {
    res.status(401).json({ error: 'Nieprawidłowe hasło' });
  }
});

// POST /api/admin/logout
router.post('/logout', (req, res) => {
  req.session.destroy();
  res.json({ success: true });
});

// GET /api/admin/check - Sprawdź czy zalogowany
router.get('/check', requireAdmin, (req, res) => {
  res.json({ authenticated: true });
});

// GET /api/admin/orders - Lista zamówień
router.get('/orders', requireAdmin, (req, res) => {
  try {
    const db = getDb();
    const { status, search, sort, order: sortOrder, page, limit } = req.query;
    
    let query = 'SELECT * FROM orders WHERE 1=1';
    const params = [];

    if (status && status !== 'all') {
      query += ' AND status = ?';
      params.push(status);
    }

    if (search) {
      query += ' AND (order_id LIKE ? OR customer_name LIKE ? OR customer_email LIKE ?)';
      const searchTerm = `%${search}%`;
      params.push(searchTerm, searchTerm, searchTerm);
    }

    // Sortowanie
    const allowedSorts = ['created_at', 'total_cost', 'status', 'customer_name'];
    const sortCol = allowedSorts.includes(sort) ? sort : 'created_at';
    const sortDir = sortOrder === 'ASC' ? 'ASC' : 'DESC';
    query += ` ORDER BY ${sortCol} ${sortDir}`;

    // Paginacja
    const pageNum = parseInt(page) || 1;
    const limitNum = Math.min(parseInt(limit) || 25, 100);
    const offset = (pageNum - 1) * limitNum;
    
    // Policz wszystkie
    const countQuery = query.replace('SELECT *', 'SELECT COUNT(*) as total');
    const totalResult = db.prepare(countQuery.split('ORDER BY')[0]).get(...params);

    query += ' LIMIT ? OFFSET ?';
    params.push(limitNum, offset);

    const orders = db.prepare(query).all(...params);

    res.json({
      orders,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total: totalResult.total,
        pages: Math.ceil(totalResult.total / limitNum)
      }
    });
  } catch (error) {
    console.error('Błąd pobierania zamówień:', error);
    res.status(500).json({ error: 'Wystąpił błąd' });
  }
});

// GET /api/admin/orders/:orderId - Szczegóły zamówienia
router.get('/orders/:orderId', requireAdmin, (req, res) => {
  try {
    const db = getDb();
    const order = db.prepare('SELECT * FROM orders WHERE order_id = ?').get(req.params.orderId);
    
    if (!order) {
      return res.status(404).json({ error: 'Zamówienie nie znalezione' });
    }

    res.json(order);
  } catch (error) {
    res.status(500).json({ error: 'Wystąpił błąd' });
  }
});

// PATCH /api/admin/orders/:orderId/status - Zmień status zamówienia
router.patch('/orders/:orderId/status', requireAdmin, (req, res) => {
  try {
    const { status } = req.body;
    const allowedStatuses = ['new', 'paid', 'printing', 'printed', 'shipped', 'delivered', 'cancelled'];
    
    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({ error: `Nieprawidłowy status. Dozwolone: ${allowedStatuses.join(', ')}` });
    }

    const db = getDb();
    
    // Ustaw odpowiednie daty
    let dateUpdate = '';
    if (status === 'printing' || status === 'printed') {
      dateUpdate = ', printed_at = CURRENT_TIMESTAMP';
    } else if (status === 'shipped') {
      dateUpdate = ', shipped_at = CURRENT_TIMESTAMP';
    }

    db.prepare(`
      UPDATE orders 
      SET status = ?, updated_at = CURRENT_TIMESTAMP ${dateUpdate}
      WHERE order_id = ?
    `).run(status, req.params.orderId);

    res.json({ success: true, status });
  } catch (error) {
    console.error('Błąd aktualizacji statusu:', error);
    res.status(500).json({ error: 'Wystąpił błąd' });
  }
});

// GET /api/admin/orders/:orderId/download - Pobierz plik STL
router.get('/orders/:orderId/download', requireAdmin, (req, res) => {
  try {
    const db = getDb();
    const order = db.prepare('SELECT file_path, file_original_name FROM orders WHERE order_id = ?')
      .get(req.params.orderId);
    
    if (!order) {
      return res.status(404).json({ error: 'Zamówienie nie znalezione' });
    }

    const filePath = order.file_path;
    
    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ error: 'Plik nie istnieje na serwerze' });
    }

    res.download(filePath, order.file_original_name);
  } catch (error) {
    console.error('Błąd pobierania pliku:', error);
    res.status(500).json({ error: 'Wystąpił błąd' });
  }
});

// DELETE /api/admin/orders/:orderId - Usuń zamówienie
router.delete('/orders/:orderId', requireAdmin, (req, res) => {
  try {
    const db = getDb();
    const order = db.prepare('SELECT file_path FROM orders WHERE order_id = ?')
      .get(req.params.orderId);
    
    if (!order) {
      return res.status(404).json({ error: 'Zamówienie nie znalezione' });
    }

    // Usuń plik
    if (order.file_path && fs.existsSync(order.file_path)) {
      fs.unlinkSync(order.file_path);
    }

    // Usuń z bazy
    db.prepare('DELETE FROM orders WHERE order_id = ?').run(req.params.orderId);

    res.json({ success: true });
  } catch (error) {
    console.error('Błąd usuwania zamówienia:', error);
    res.status(500).json({ error: 'Wystąpił błąd' });
  }
});

// GET /api/admin/stats - Statystyki
router.get('/stats', requireAdmin, (req, res) => {
  try {
    const db = getDb();
    
    const stats = {
      total: db.prepare('SELECT COUNT(*) as count FROM orders').get().count,
      new: db.prepare("SELECT COUNT(*) as count FROM orders WHERE status = 'new'").get().count,
      paid: db.prepare("SELECT COUNT(*) as count FROM orders WHERE status = 'paid'").get().count,
      printing: db.prepare("SELECT COUNT(*) as count FROM orders WHERE status = 'printing'").get().count,
      shipped: db.prepare("SELECT COUNT(*) as count FROM orders WHERE status = 'shipped'").get().count,
      revenue: db.prepare("SELECT COALESCE(SUM(total_cost), 0) as sum FROM orders WHERE payment_status = 'paid'").get().sum,
      todayOrders: db.prepare("SELECT COUNT(*) as count FROM orders WHERE date(created_at) = date('now')").get().count,
    };

    res.json(stats);
  } catch (error) {
    res.status(500).json({ error: 'Wystąpił błąd' });
  }
});

// GET /api/admin/export - Eksport zamówień do CSV
router.get('/export', requireAdmin, (req, res) => {
  try {
    const db = getDb();
    const orders = db.prepare('SELECT * FROM orders ORDER BY created_at DESC').all();

    const headers = [
      'ID Zamówienia', 'Status', 'Klient', 'Email', 'Telefon',
      'Plik', 'Objętość (cm³)', 'Waga (g)', 'Wypełnienie (%)', 'Materiał', 'Kolor',
      'Koszt materiału', 'Koszt wysyłki', 'Suma', 'Płatność',
      'Paczkomat', 'Adres paczkomatu', 'Data zamówienia', 'Data płatności'
    ];

    let csv = '\uFEFF' + headers.join(';') + '\n'; // BOM for Excel UTF-8

    for (const o of orders) {
      csv += [
        o.order_id, o.status, o.customer_name, o.customer_email, o.customer_phone || '',
        o.file_original_name, o.model_volume_cm3?.toFixed(2), o.estimated_weight_g?.toFixed(2),
        o.infill_percent, o.material, o.color,
        o.material_cost?.toFixed(2), o.shipping_cost?.toFixed(2), o.total_cost?.toFixed(2),
        o.payment_status,
        o.inpost_locker_name, o.inpost_locker_address || '', o.created_at, o.paid_at || ''
      ].map(v => `"${String(v).replace(/"/g, '""')}"`).join(';') + '\n';
    }

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="zamowienia-${new Date().toISOString().slice(0,10)}.csv"`);
    res.send(csv);
  } catch (error) {
    res.status(500).json({ error: 'Wystąpił błąd' });
  }
});

// POST /api/admin/orders/:orderId/send-to-printer - Bezpośrednie wysłanie na drukarkę 3D
router.post('/orders/:orderId/send-to-printer', requireAdmin, async (req, res) => {
  try {
    const db = getDb();
    const order = db.prepare('SELECT * FROM orders WHERE order_id = ?').get(req.params.orderId);
    
    if (!order) {
      return res.status(404).json({ error: 'Zamówienie nie znalezione' });
    }

    if (!order.file_path || !fs.existsSync(order.file_path)) {
      return res.status(404).json({ error: 'Plik modelu nie istnieje na dysku' });
    }

    const printerType = process.env.PRINTER_TYPE || 'folder'; // 'octoprint', 'moonraker', 'folder'
    const printerUrl = process.env.PRINTER_URL; // np. http://192.168.1.50
    const printerApiKey = process.env.PRINTER_API_KEY;
    const watchFolder = process.env.PRINTER_WATCH_FOLDER || path.join(__dirname, '..', 'data', 'printer_queue');

    let resultMessage = '';

    if (printerType === 'folder' || !printerUrl) {
      // Kopiowanie do lokalnego folderu kolejki drukarki / Slicera
      if (!fs.existsSync(watchFolder)) {
        fs.mkdirSync(watchFolder, { recursive: true });
      }
      const destFileName = `${order.order_id}_${order.material}_${order.infill_percent}pct_${order.file_original_name}`;
      const destPath = path.join(watchFolder, destFileName);
      fs.copyFileSync(order.file_path, destPath);
      resultMessage = `Plik skopiowany do folderu kolejki druku: ${destPath}`;
    } else if (printerType === 'octoprint') {
      // Integracja z OctoPrint REST API
      const fileBuffer = fs.readFileSync(order.file_path);
      const boundary = '----WebKitFormBoundary' + Math.random().toString(36).substring(2);
      
      const payloadHeader = Buffer.from(
        `--${boundary}\r\nContent-Disposition: form-data; name="file"; filename="${order.file_original_name}"\r\nContent-Type: application/octet-stream\r\n\r\n`
      );
      const payloadFooter = Buffer.from(`\r\n--${boundary}--\r\n`);
      const body = Buffer.concat([payloadHeader, fileBuffer, payloadFooter]);

      const octoRes = await fetch(`${printerUrl.replace(/\/$/, '')}/api/files/local`, {
        method: 'POST',
        headers: {
          'X-Api-Key': printerApiKey || '',
          'Content-Type': `multipart/form-data; boundary=${boundary}`
        },
        body: body
      });

      if (!octoRes.ok) {
        throw new Error(`OctoPrint API zwróciło status: ${octoRes.status}`);
      }
      resultMessage = 'Plik pomyślnie wysłany do OctoPrint!';
    } else if (printerType === 'moonraker') {
      // Integracja z Moonraker / Klipper API
      const fileBuffer = fs.readFileSync(order.file_path);
      const boundary = '----WebKitFormBoundary' + Math.random().toString(36).substring(2);
      
      const payloadHeader = Buffer.from(
        `--${boundary}\r\nContent-Disposition: form-data; name="file"; filename="${order.file_original_name}"\r\nContent-Type: application/octet-stream\r\n\r\n`
      );
      const payloadFooter = Buffer.from(`\r\n--${boundary}--\r\n`);
      const body = Buffer.concat([payloadHeader, fileBuffer, payloadFooter]);

      const headers = { 'Content-Type': `multipart/form-data; boundary=${boundary}` };
      if (printerApiKey) headers['X-Api-Key'] = printerApiKey;

      const moonRes = await fetch(`${printerUrl.replace(/\/$/, '')}/server/files/upload`, {
        method: 'POST',
        headers,
        body: body
      });

      if (!moonRes.ok) {
        throw new Error(`Moonraker API zwróciło status: ${moonRes.status}`);
      }
      resultMessage = 'Plik pomyślnie wysłany do Klipper/Moonraker!';
    }

    // Automatycznie zaktualizuj status na 'printing'
    db.prepare(`
      UPDATE orders 
      SET status = 'printing', updated_at = CURRENT_TIMESTAMP, printed_at = CURRENT_TIMESTAMP 
      WHERE order_id = ?
    `).run(req.params.orderId);

    res.json({
      success: true,
      message: resultMessage,
      status: 'printing'
    });
  } catch (error) {
    console.error('Błąd wysyłania na drukarkę:', error);
    res.status(500).json({ error: 'Nie udało się wysłać na drukarkę: ' + error.message });
  }
});

module.exports = router;
