const express = require('express');
const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);
const { getDb } = require('../database');

const router = express.Router();

// POST /api/payment/create-session - Utwórz sesję płatności Stripe
router.post('/create-session', async (req, res) => {
  try {
    const { orderId } = req.body;

    if (!orderId) {
      return res.status(400).json({ error: 'Brak ID zamówienia' });
    }

    const db = getDb();
    const order = db.prepare('SELECT * FROM orders WHERE order_id = ?').get(orderId);

    if (!order) {
      return res.status(404).json({ error: 'Zamówienie nie znalezione' });
    }

    if (order.payment_status === 'paid') {
      return res.status(400).json({ error: 'Zamówienie już opłacone' });
    }

    const baseUrl = process.env.BASE_URL || `http://localhost:${process.env.PORT || 3000}`;

    // Kwota w groszach (Stripe wymaga najmniejszej jednostki waluty)
    const amountInGrosze = Math.round(order.total_cost * 100);

    const session = await stripe.checkout.sessions.create({
      payment_method_types: ['card', 'p24', 'blik'], // Karty, Przelewy24, BLIK
      line_items: [
        {
          price_data: {
            currency: 'pln',
            product_data: {
              name: `Wydruk 3D - ${order.file_original_name}`,
              description: `Materiał: ${order.material}, Kolor: ${order.color}, Wypełnienie: ${order.infill_percent}%, Waga: ~${order.estimated_weight_g?.toFixed(1)}g`,
            },
            unit_amount: Math.round(order.material_cost * 100),
          },
          quantity: 1,
        },
        {
          price_data: {
            currency: 'pln',
            product_data: {
              name: 'Wysyłka InPost Paczkomat',
              description: `Paczkomat: ${order.inpost_locker_name || order.inpost_locker_id}`,
            },
            unit_amount: Math.round(order.shipping_cost * 100),
          },
          quantity: 1,
        }
      ],
      mode: 'payment',
      success_url: `${baseUrl}/?status=success&orderId=${orderId}`,
      cancel_url: `${baseUrl}/?status=cancel&orderId=${orderId}`,
      customer_email: order.customer_email,
      metadata: {
        orderId: orderId,
      },
      locale: 'pl',
    });

    // Zapisz session ID
    db.prepare('UPDATE orders SET stripe_session_id = ? WHERE order_id = ?')
      .run(session.id, orderId);

    res.json({ sessionId: session.id, url: session.url });

  } catch (error) {
    console.error('Błąd tworzenia sesji Stripe:', error);
    res.status(500).json({ error: 'Nie udało się utworzyć sesji płatności: ' + error.message });
  }
});

// POST /api/payment/webhook - Webhook Stripe
router.post('/webhook', async (req, res) => {
  const sig = req.headers['stripe-signature'];
  let event;

  try {
    event = stripe.webhooks.constructEvent(
      req.body,
      sig,
      process.env.STRIPE_WEBHOOK_SECRET
    );
  } catch (err) {
    console.error('Błąd weryfikacji webhook:', err.message);
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }

  const db = getDb();

  switch (event.type) {
    case 'checkout.session.completed': {
      const session = event.data.object;
      const orderId = session.metadata.orderId;

      if (orderId) {
        db.prepare(`
          UPDATE orders 
          SET payment_status = 'paid', 
              status = 'paid',
              stripe_payment_intent = ?,
              paid_at = CURRENT_TIMESTAMP,
              updated_at = CURRENT_TIMESTAMP
          WHERE order_id = ?
        `).run(session.payment_intent, orderId);

        console.log(`✅ Zamówienie ${orderId} opłacone!`);
      }
      break;
    }

    case 'checkout.session.expired': {
      const session = event.data.object;
      const orderId = session.metadata.orderId;

      if (orderId) {
        db.prepare(`
          UPDATE orders 
          SET payment_status = 'expired',
              updated_at = CURRENT_TIMESTAMP
          WHERE order_id = ?
        `).run(orderId);
      }
      break;
    }
  }

  res.json({ received: true });
});

// GET /api/payment/status/:orderId - Sprawdź status płatności
router.get('/status/:orderId', (req, res) => {
  try {
    const db = getDb();
    const order = db.prepare(
      'SELECT order_id, payment_status, status FROM orders WHERE order_id = ?'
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
