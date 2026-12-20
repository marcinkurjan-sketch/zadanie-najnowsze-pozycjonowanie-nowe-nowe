const express = require('express');
const { blogPosts } = require('../data/blog-posts');

const router = express.Router();

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function formatDatePl(isoDate) {
  const date = new Date(isoDate + 'T12:00:00Z');
  return date.toLocaleDateString('pl-PL', {
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });
}

function getBaseUrl(req) {
  const envUrl = (process.env.BASE_URL || '').replace(/\/+$/, '');
  const host = req.get('host');
  if (host && (!envUrl || envUrl.includes('localhost'))) {
    const proto = req.get('x-forwarded-proto') || req.protocol || 'http';
    return `${proto.split(',')[0].trim()}://${host}`;
  }
  return envUrl || `${req.protocol}://${host}`;
}

function renderLayout({ title, description, canonicalUrl, ogType = 'website', preloadImage = null, jsonLd = null, bodyHtml }) {
  const jsonLdTag = jsonLd
    ? `<script type="application/ld+json">${JSON.stringify(jsonLd)}</script>`
    : '';
  const preloadTag = preloadImage
    ? `<link rel="preload" as="image" href="${escapeHtml(preloadImage)}" fetchpriority="high">`
    : '';

  return `<!DOCTYPE html>
<html lang="pl">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${escapeHtml(title)}</title>
  <meta name="description" content="${escapeHtml(description)}">
  <link rel="canonical" href="${escapeHtml(canonicalUrl)}">
  <link rel="icon" href="/favicon.svg" type="image/svg+xml">
  <meta name="theme-color" content="#0b0b0d">

  <!-- Open Graph -->
  <meta property="og:type" content="${escapeHtml(ogType)}">
  <meta property="og:locale" content="pl_PL">
  <meta property="og:site_name" content="MMK Druk3D Studio">
  <meta property="og:title" content="${escapeHtml(title)}">
  <meta property="og:description" content="${escapeHtml(description)}">
  <meta property="og:url" content="${escapeHtml(canonicalUrl)}">

  <!-- Preload LCP + asynchroniczne fonty Google -->
  ${preloadTag}
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Roboto:wght@400;500;700&family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@24,400,0,0&display=swap" media="print" onload="this.media='all'">
  <noscript><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Roboto:wght@400;500;700&family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@24,400,0,0&display=swap"></noscript>

  <link rel="stylesheet" href="/css/style.css?v=wcag21">
  ${jsonLdTag}
</head>
<body>

  <!-- ===================== WCAG 2.1 SKIP LINK (2.4.1) ===================== -->
  <a href="#main-content" class="skip-link">Przejdź do głównej treści</a>

  <!-- ===================== WCAG 2.1 PASEK UŁATWIEŃ DOSTĘPU ===================== -->
  <div class="wcag-bar" role="region" aria-label="Ułatwienia dostępu WCAG 2.1">
    <div class="container wcag-bar__inner">
      <span class="wcag-bar__label">
        <span class="material-symbols-outlined" style="font-size: 16px;" aria-hidden="true">accessibility_new</span>
        <span>Dostępność WCAG 2.1:</span>
      </span>
      <div class="wcag-bar__controls">
        <button type="button" class="wcag-btn" id="wcag-font-normal" aria-pressed="true" title="Domyślny rozmiar tekstu">A</button>
        <button type="button" class="wcag-btn" id="wcag-font-lg" aria-pressed="false" title="Powiększ tekst (115%)">A+</button>
        <button type="button" class="wcag-btn" id="wcag-font-xl" aria-pressed="false" title="Duży tekst (130%)">A++</button>
        <button type="button" class="wcag-btn" id="wcag-contrast" aria-pressed="false" title="Przełącz tryb wysokiego kontrastu (czarno-żółty)">Wysoki kontrast</button>
        <button type="button" class="wcag-btn" id="wcag-links" aria-pressed="false" title="Podkreśl wszystkie linki">Podkreśl linki</button>
      </div>
    </div>
  </div>

  <!-- ===================== M3 TOP APP BAR ===================== -->
  <header class="header">
    <div class="container header__inner">
      <a href="/" class="header__logo" aria-label="MMK Druk3D Studio – strona główna">
        <div class="header__logo-img-wrap">
          <img src="/images/mmk-logo.jpg" alt="MMK – logo drukarki 3D" class="brand-logo-img" width="54" height="54">
        </div>
        <div>
          <div class="header__title">MMK Druk3D Studio</div>
          <div class="header__subtitle">Wydruki 3D na zamówienie • Wycena online</div>
        </div>
      </a>
      <nav class="header__nav" aria-label="Nawigacja główna">
        <a href="/" class="header-nav-link">
          <span class="material-symbols-outlined" style="font-size: 18px;">calculate</span>
          <span>Wyceń wydruk</span>
        </a>
        <a href="/blog" class="header-nav-link active" aria-current="page">
          <span class="material-symbols-outlined" style="font-size: 18px;">article</span>
          <span>Blog o druku 3D</span>
        </a>
      </nav>
    </div>
  </header>

  <main class="main" id="main-content" tabindex="-1">
    <div class="container">
      ${bodyHtml}
    </div>
  </main>

  <!-- M3 Footer -->
  <footer class="footer">
    <div class="container">
      <nav class="footer__nav" aria-label="Stopka">
        <a href="/">Wyceń wydruk 3D online</a>
        <a href="/blog">Blog o druku 3D</a>
        <a href="/#faq-materialy">Materiały do druku 3D</a>
        <a href="/#faq-plik-stl">Przygotowanie pliku STL</a>
        <a href="/admin" rel="nofollow">Panel administratora</a>
      </nav>
      <p>© 2026 Druk3D Studio • Druk 3D na zamówienie z wysyłką do Paczkomatów InPost</p>
    </div>
  </footer>

  <script defer src="/js/wcag.js"></script>
</body>
</html>`;
}

// GET /blog — Lista wpisów z filtrowaniem po kategorii
router.get('/', (req, res) => {
  const baseUrl = getBaseUrl(req);
  const selectedCategory = (req.query.kategoria || '').trim();
  const categories = [...new Set(blogPosts.map(p => p.category))];

  const filteredPosts = selectedCategory
    ? blogPosts.filter(p => p.category.toLowerCase() === selectedCategory.toLowerCase())
    : blogPosts;

  const chipsHtml = [
    `<a href="/blog" class="blog-chip ${!selectedCategory ? 'active' : ''}">Wszystkie (${blogPosts.length})</a>`,
    ...categories.map(cat => {
      const count = blogPosts.filter(p => p.category === cat).length;
      const isActive = selectedCategory.toLowerCase() === cat.toLowerCase();
      return `<a href="/blog?kategoria=${encodeURIComponent(cat)}" class="blog-chip ${isActive ? 'active' : ''}">${escapeHtml(cat)} (${count})</a>`;
    })
  ].join('');

  const cardsHtml = filteredPosts.length > 0
    ? filteredPosts.map((post, idx) => `
      <article class="blog-card blog-card--with-img">
        ${post.image ? `
        <a href="/blog/${encodeURIComponent(post.slug)}" class="blog-card__img-link" aria-label="${escapeHtml(post.title)}">
          <img src="${escapeHtml(post.image)}" alt="${escapeHtml(post.imageAlt || post.title)}" class="blog-card__img" width="800" height="450" ${idx < 2 ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async">
        </a>` : ''}
        <div class="blog-card__body">
          <div class="blog-card__header">
            <span class="blog-card__category">
              <span class="material-symbols-outlined" style="font-size: 16px;" aria-hidden="true">${escapeHtml(post.icon)}</span>
              ${escapeHtml(post.category)}
            </span>
            <span class="blog-card__meta">${escapeHtml(post.readTime)}</span>
          </div>
          <h2 class="blog-card__title">
            <a href="/blog/${encodeURIComponent(post.slug)}">${escapeHtml(post.title)}</a>
          </h2>
          <p class="blog-card__excerpt">${escapeHtml(post.excerpt)}</p>
          <div class="blog-card__footer">
            <time datetime="${escapeHtml(post.publishedAt)}">${formatDatePl(post.publishedAt)}</time>
            <a href="/blog/${encodeURIComponent(post.slug)}" class="blog-card__readmore" aria-label="Przeczytaj poradnik: ${escapeHtml(post.title)}">
              <span>Czytaj poradnik</span>
              <span class="material-symbols-outlined" style="font-size: 18px;" aria-hidden="true">arrow_forward</span>
            </a>
          </div>
        </div>
      </article>
    `).join('')
    : `<div class="card" style="text-align: center;">
        <p style="color: var(--md-sys-color-on-surface-variant); margin-bottom: 16px;">Brak artykułów w wybranej kategorii.</p>
        <a href="/blog" class="btn btn-primary">Pokaż wszystkie artykuły</a>
      </div>`;

  const bodyHtml = `
    <nav class="breadcrumbs" aria-label="Ścieżka nawigacji">
      <a href="/">Strona główna</a>
      <span aria-hidden="true">›</span>
      <span>Blog o druku 3D</span>
    </nav>

    <section class="intro" aria-labelledby="blog-title">
      <h1 class="intro__title" id="blog-title">Blog o druku 3D</h1>
      <p class="intro__lead">
        Praktyczne poradniki o technologii FDM, doborze materiałów PLA, PETG, ABS i TPU,
        przygotowaniu plików STL oraz projektowaniu wytrzymałych części 3D.
      </p>
    </section>

    <div class="blog-chips" role="navigation" aria-label="Kategorie bloga">
      ${chipsHtml}
    </div>

    <section class="blog-grid" aria-label="Lista artykułów">
      ${cardsHtml}
    </section>

    <section class="blog-cta">
      <div class="blog-cta__content">
        <h2>Masz już gotowy model 3D?</h2>
        <p>Prześlij plik STL, OBJ, 3MF lub STEP i poznaj dokładną cenę wydruku w kilka sekund.</p>
      </div>
      <a href="/" class="btn btn-primary btn-lg">
        <span class="material-symbols-outlined">upload_file</span>
        <span>Wyceń wydruk online</span>
      </a>
    </section>
  `;

  const jsonLd = [
    {
      '@context': 'https://schema.org',
      '@type': 'Blog',
      name: 'Blog o druku 3D – Druk3D Studio',
      description: 'Poradniki o druku 3D FDM, materiałach PLA, PETG, ABS, TPU i przygotowaniu plików STL.',
      url: `${baseUrl}/blog`,
      inLanguage: 'pl-PL',
      blogPost: blogPosts.map(p => ({
        '@type': 'BlogPosting',
        headline: p.title,
        url: `${baseUrl}/blog/${p.slug}`,
        datePublished: p.publishedAt
      }))
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Strona główna', item: `${baseUrl}/` },
        { '@type': 'ListItem', position: 2, name: 'Blog o druku 3D', item: `${baseUrl}/blog` }
      ]
    }
  ];

  res.type('html').send(renderLayout({
    title: 'Blog o druku 3D – poradniki, materiały i wycena | MMK Druk3D Studio',
    description: 'Praktyczny blog o druku 3D FDM: porównanie filamentów PLA, PETG, ABS i TPU, przygotowanie plików STL, dobór wypełnienia i projektowanie części.',
    canonicalUrl: `${baseUrl}/blog`,
    preloadImage: filteredPosts[0]?.image || null,
    jsonLd,
    bodyHtml
  }));
});

// GET /blog/:slug — Pojedynczy artykuł
router.get('/:slug', (req, res) => {
  const baseUrl = getBaseUrl(req);
  const post = blogPosts.find(p => p.slug === req.params.slug);

  if (!post) {
    const notFoundHtml = `
      <div class="card" style="text-align: center; padding: 56px 24px;">
        <span class="material-symbols-outlined" style="font-size: 64px; color: var(--md-sys-color-outline); margin-bottom: 16px;">article</span>
        <h1 style="font-size: 1.75rem; margin-bottom: 12px;">Nie znaleziono artykułu</h1>
        <p style="color: var(--md-sys-color-on-surface-variant); margin-bottom: 24px;">
          Wpis o podanym adresie nie istnieje lub został przeniesiony.
        </p>
        <a href="/blog" class="btn btn-primary">Wróć na blog o druku 3D</a>
      </div>
    `;
    return res.status(404).type('html').send(renderLayout({
      title: 'Nie znaleziono artykułu | Blog Druk3D Studio',
      description: 'Wpis blogowy nie został znaleziony.',
      canonicalUrl: `${baseUrl}/blog`,
      bodyHtml: notFoundHtml
    }));
  }

  const related = blogPosts.filter(p => p.slug !== post.slug).slice(0, 3);
  const relatedHtml = related.map(r => `
    <a href="/blog/${encodeURIComponent(r.slug)}" class="related-card related-card--with-img">
      ${r.image ? `<img src="${escapeHtml(r.image)}" alt="${escapeHtml(r.imageAlt || r.title)}" class="related-card__thumb" width="800" height="450" loading="lazy" decoding="async">` : ''}
      <div class="related-card__inner">
        <span class="blog-card__category">${escapeHtml(r.category)}</span>
        <h3>${escapeHtml(r.title)}</h3>
        <span class="related-card__time">${escapeHtml(r.readTime)}</span>
      </div>
    </a>
  `).join('');

  const bodyHtml = `
    <nav class="breadcrumbs" aria-label="Ścieżka nawigacji">
      <a href="/">Strona główna</a>
      <span aria-hidden="true">›</span>
      <a href="/blog">Blog o druku 3D</a>
      <span aria-hidden="true">›</span>
      <span>${escapeHtml(post.title)}</span>
    </nav>

    <article class="card blog-article">
      <header class="blog-article__header">
        <div class="blog-article__meta">
          <a href="/blog?kategoria=${encodeURIComponent(post.category)}" class="blog-card__category">
            <span class="material-symbols-outlined" style="font-size: 16px;">${escapeHtml(post.icon)}</span>
            ${escapeHtml(post.category)}
          </a>
          <time datetime="${escapeHtml(post.publishedAt)}">${formatDatePl(post.publishedAt)}</time>
          <span>•</span>
          <span>${escapeHtml(post.readTime)}</span>
        </div>
        <h1 class="blog-article__title">${escapeHtml(post.title)}</h1>
        <p class="blog-article__lead">${escapeHtml(post.excerpt)}</p>
      </header>

      ${post.image ? `
      <figure class="blog-article__cover">
        <img src="${escapeHtml(post.image)}" alt="${escapeHtml(post.imageAlt || post.title)}" width="800" height="450" fetchpriority="high" decoding="async">
      </figure>` : ''}

      <div class="blog-article__content">
        ${post.content}
      </div>

      <footer class="blog-article__footer">
        <a href="/blog" class="btn btn-outline">
          <span class="material-symbols-outlined">arrow_back</span>
          <span>Wszystkie artykuły</span>
        </a>
        <a href="/" class="btn btn-primary">
          <span class="material-symbols-outlined">upload_file</span>
          <span>Przejdź do wyceny 3D</span>
        </a>
      </footer>
    </article>

    <section class="related-posts" aria-labelledby="related-heading">
      <h2 id="related-heading" class="related-posts__title">Przeczytaj także</h2>
      <div class="related-posts__grid">
        ${relatedHtml}
      </div>
    </section>
  `;

  const jsonLd = [
    {
      '@context': 'https://schema.org',
      '@type': 'BlogPosting',
      headline: post.title,
      description: post.metaDescription,
      image: post.image ? `${baseUrl}${post.image}` : undefined,
      datePublished: post.publishedAt,
      dateModified: post.publishedAt,
      inLanguage: 'pl-PL',
      author: {
        '@type': 'Organization',
        name: 'Druk3D Studio'
      },
      publisher: {
        '@type': 'Organization',
        name: 'Druk3D Studio'
      },
      mainEntityOfPage: {
        '@type': 'WebPage',
        '@id': `${baseUrl}/blog/${post.slug}`
      }
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Strona główna', item: `${baseUrl}/` },
        { '@type': 'ListItem', position: 2, name: 'Blog o druku 3D', item: `${baseUrl}/blog` },
        { '@type': 'ListItem', position: 3, name: post.title, item: `${baseUrl}/blog/${post.slug}` }
      ]
    }
  ];

  res.type('html').send(renderLayout({
    title: `${post.title} | Blog MMK Druk3D Studio`,
    description: post.metaDescription,
    canonicalUrl: `${baseUrl}/blog/${post.slug}`,
    ogType: 'article',
    preloadImage: post.image || null,
    jsonLd,
    bodyHtml
  }));
});

module.exports = router;
