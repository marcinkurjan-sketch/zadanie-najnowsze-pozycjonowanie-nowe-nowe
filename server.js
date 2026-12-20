require('dotenv').config();
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const session = require('express-session');
const path = require('path');
const { getDb } = require('./database');

const app = express();
const PORT = process.env.PORT || 3000;
const zlib = require('zlib');

// Zaufaj nagłówkom proxy (Cloudflare / Nginx), aby req.protocol zwracało poprawnie https
app.set('trust proxy', 1);

// Lekka kompresja gzip dla zasobów tekstowych (HTML, CSS, JS, JSON, XML, SVG)
app.use((req, res, next) => {
  const acceptEncoding = req.headers['accept-encoding'] || '';
  if (!acceptEncoding.includes('gzip')) return next();

  const origSend = res.send.bind(res);
  res.send = (body) => {
    const type = String(res.getHeader('Content-Type') || '');
    const isCompressible = /text\/|json|xml|javascript|svg/i.test(type);
    if (isCompressible && body && (typeof body === 'string' || Buffer.isBuffer(body)) && body.length > 512) {
      const gz = zlib.gzipSync(body);
      res.setHeader('Content-Encoding', 'gzip');
      res.setHeader('Vary', 'Accept-Encoding');
      res.setHeader('Content-Length', gz.length);
      return origSend(gz);
    }
    return origSend(body);
  };
  next();
});

// === Middleware ===

// Helmet z poluzowanym CSP dla CDN (Three.js, InPost, Stripe)
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: [
        "'self'", "'unsafe-inline'", "'unsafe-eval'",
        "https://cdn.jsdelivr.net",
        "https://cdnjs.cloudflare.com",
        "https://unpkg.com",
        "https://js.stripe.com",
        "https://geowidget.inpost.pl"
      ],
      scriptSrcAttr: ["'unsafe-inline'"],
      styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com", "https://geowidget.inpost.pl"],
      fontSrc: ["'self'", "https://fonts.gstatic.com"],
      imgSrc: ["'self'", "data:", "blob:", "https:"],
      frameSrc: ["https://js.stripe.com", "https://geowidget.inpost.pl", "https://hooks.stripe.com"],
      connectSrc: ["'self'", "https://api.stripe.com", "https://geowidget.inpost.pl"]
    }
  }
}));

app.use(cors());

// Stripe webhook wymaga raw body - musi być PRZED express.json()
app.use('/api/payment/webhook', express.raw({ type: 'application/json' }));

app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));

app.use(session({
  secret: process.env.SESSION_SECRET || 'zmien-to-na-cos-losowego',
  resave: false,
  saveUninitialized: false,
  cookie: { secure: false, maxAge: 24 * 60 * 60 * 1000 } // 24h
}));

// === SEO (Google Search Central – SEO starter guide) ===
const fs = require('fs');
const { blogPosts } = require('./data/blog-posts');
const INDEX_PATH = path.join(__dirname, 'public', 'index.html');

// Dynamiczny BASE_URL dopasowany do bieżącej domeny i protokołu (https/http)
function getRequestBaseUrl(req) {
  const envUrl = (process.env.BASE_URL || '').replace(/\/+$/, '');
  const host = req.get('host');
  if (host && (!envUrl || envUrl.includes('localhost'))) {
    const proto = req.get('x-forwarded-proto') || req.protocol || 'http';
    return `${proto.split(',')[0].trim()}://${host}`;
  }
  return envUrl || `http://localhost:${PORT}`;
}

// Jeden adres URL dla każdej treści: przekierowanie duplikatów na wersję kanoniczną
app.get(['/index.html', '/admin.html', '/blog.html'], (req, res) => {
  const target = req.path === '/admin.html' ? '/admin' : req.path === '/blog.html' ? '/blog' : '/';
  const qs = req.originalUrl.includes('?') ? req.originalUrl.slice(req.originalUrl.indexOf('?')) : '';
  res.redirect(301, target + qs);
});

// Panel admina i API nie powinny pojawiać się w wynikach wyszukiwania
app.use(['/admin', '/api'], (req, res, next) => {
  res.set('X-Robots-Tag', 'noindex, nofollow');
  next();
});

// robots.txt z prawdziwą domeną
app.get('/robots.txt', (req, res) => {
  const baseUrl = getRequestBaseUrl(req);
  res.set('Cache-Control', 'public, max-age=3600');
  res.type('text/plain').send([
    '# robots.txt – MMK Druk3D Studio',
    'User-agent: *',
    'Allow: /',
    'Allow: /blog',
    '',
    '# Zasoby prywatne, panel admina i pliki klientów',
    'Disallow: /admin',
    'Disallow: /api/',
    'Disallow: /uploads/',
    '',
    `Sitemap: ${baseUrl}/sitemap.xml`,
    ''
  ].join('\n'));
});

// Mapa witryny z ważnymi, publicznymi adresami URL
app.get('/sitemap.xml', (req, res) => {
  const baseUrl = getRequestBaseUrl(req);
  const lastmod = fs.statSync(INDEX_PATH).mtime.toISOString().slice(0, 10);
  const latestPostDate = blogPosts[0]?.publishedAt || lastmod;
  const blogUrls = blogPosts.map(post => `  <url>
    <loc>${baseUrl}/blog/${post.slug}</loc>
    <lastmod>${post.publishedAt}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.7</priority>
  </url>`).join('\n');

  res.set('Cache-Control', 'public, max-age=3600');
  res.type('application/xml').send(
`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>${baseUrl}/</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>1.0</priority>
  </url>
  <url>
    <loc>${baseUrl}/blog</loc>
    <lastmod>${latestPostDate}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.8</priority>
  </url>
${blogUrls}
</urlset>
`);
});

// Strona główna z adresem kanonicznym podstawionym dynamicznie
app.get('/', (req, res) => {
  const baseUrl = getRequestBaseUrl(req);
  const html = fs.readFileSync(INDEX_PATH, 'utf8').replace(/__BASE_URL__/g, baseUrl);
  res.type('html').send(html);
});

// Pliki statyczne z długim cache (wydajność Lighthouse)
app.use(express.static(path.join(__dirname, 'public'), {
  index: false,
  maxAge: '7d',
  etag: true
}));

// Konfiguracja dla frontendu
app.get('/api/config', (req, res) => {
  res.json({
    stripePublishableKey: process.env.STRIPE_PUBLISHABLE_KEY,
    inpostToken: process.env.INPOST_GEOWIDGET_TOKEN,
    pricePer100g: parseFloat(process.env.PRICE_PER_100G) || 100.00,
    shippingCost: parseFloat(process.env.SHIPPING_COST) || 16.00,
    plaDensity: parseFloat(process.env.PLA_DENSITY) || 1.24,
    materialPrices: {
      PLA: parseFloat(process.env.PRICE_PLA_100G) || 100.00,
      PETG: parseFloat(process.env.PRICE_PETG_100G) || 115.00,
      ABS: parseFloat(process.env.PRICE_ABS_100G) || 130.00,
      TPU: parseFloat(process.env.PRICE_TPU_100G) || 160.00
    }
  });
});

// === Routes ===
app.use('/blog', require('./routes/blog'));
app.use('/api/orders', require('./routes/orders'));
app.use('/api/payment', require('./routes/payment'));
app.use('/api/admin', require('./routes/admin'));

// Panel admina
app.get('/admin', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'admin.html'));
});

// Inicjalizacja bazy
getDb();

app.listen(PORT, () => {
  console.log(`\n🖨️  Druk3D Shop działa na http://localhost:${PORT}`);
  console.log(`📋 Panel admina: http://localhost:${PORT}/admin`);
  console.log(`\n💡 Aby skonfigurować, skopiuj .env.example do .env i uzupełnij klucze.\n`);
});

module.exports = app;
