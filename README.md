# Druk3D Shop 🖨️

Kompletna aplikacja webowa do zamawiania wydruków 3D online.

## ✨ Funkcje

- **Upload modelu 3D** — STL, OBJ, 3MF, STEP (drag & drop + podgląd 3D)
- **Automatyczna wycena** — parser STL liczy objętość → wagę → cenę (100 zł / 100g dla PLA)
- **Konfigurator wydruku** — wybór wypełnienia, materiału, koloru, warstwy
- **Bramka płatności Stripe** — karty, BLIK, Przelewy24
- **InPost Paczkomaty** — wybór paczkomatu z mapy (GeoWidget)
- **Panel admina** — zarządzanie zamówieniami, pobieranie plików STL, wysyłka na drukarkę (OctoPrint/Moonraker/Kolejka)
- **Responsywny design** — działa na desktop i mobile

## 🚀 Szybki Start

### 1. Zainstaluj zależności

```bash
cd druk3d-shop
npm install
```

### 2. Konfiguracja

Skopiuj plik konfiguracyjny i uzupełnij swoje klucze:

```bash
cp .env.example .env
```

Edytuj `.env`:

```env
# Stripe - https://dashboard.stripe.com/test/apikeys
STRIPE_SECRET_KEY=sk_test_...
STRIPE_PUBLISHABLE_KEY=pk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...

# InPost - https://manager.paczkomaty.pl
INPOST_GEOWIDGET_TOKEN=eyJ...

# Hasło do panelu admina
ADMIN_PASSWORD=MojeSuperHaslo123
```

### 3. Uruchom

```bash
npm start
```

Aplikacja będzie dostępna na: **http://localhost:3000**
Panel admina: **http://localhost:3000/admin**

## 🔧 Konfiguracja szczegółowa

### Stripe (bramka płatności)

1. Zarejestruj konto na [stripe.com](https://stripe.com)
2. Przejdź do **Dashboard → Developers → API keys**
3. Skopiuj klucze testowe (zaczynające się od `sk_test_` i `pk_test_`)
4. Skonfiguruj webhook:
   - URL: `https://twoja-domena.pl/api/payment/webhook`
   - Eventy: `checkout.session.completed`, `checkout.session.expired`
   - Skopiuj Webhook Secret (`whsec_...`)

> ⚠️ Na produkcji zamień klucze testowe na produkcyjne (bez `_test_`)!

### InPost GeoWidget

1. Zaloguj się na [manager.paczkomaty.pl](https://manager.paczkomaty.pl)
2. Wygeneruj token API dla GeoWidget
3. Wklej token do `.env`

> Bez tokenu InPost aplikacja pokazuje pole na ręczne wpisanie nazwy paczkomatu.

### Wycena

Domyślne parametry wyceny (edytuj w `.env`):

| Parametr | Wartość | Opis |
|---|---|---|
| `PRICE_PLA_100G` | 100.00 zł | PLA (baza) |
| `PRICE_PETG_100G` | 115.00 zł | PETG (+15%) |
| `PRICE_ABS_100G` | 130.00 zł | ABS (+30%) |
| `PRICE_TPU_100G` | 160.00 zł | TPU / Guma (+60%) |
| `SHIPPING_COST` | 16.00 zł | Stały koszt wysyłki InPost |
| `PLA_DENSITY` | 1.24 g/cm³ | Gęstość PLA |

Algorytm wyceny:
1. Parser STL liczy objętość modelu (cm³)
2. Skalibrowana waga = objętość × gęstość × (obrysy + wypełnienie) × kalibracja slicera (0.865)
3. Koszt materiału = (waga / 100g) × stawka_materiału
4. Suma = koszt materiału + 16 zł wysyłka InPost

## 📋 Panel Admina — Workflow

1. **Zaloguj się** hasłem z `.env`
2. **Przeglądaj zamówienia** — filtruj po statusie, szukaj
3. **Pobierz plik STL** — kliknij ⬇️ przy zamówieniu → wyślij na drukarkę
4. **Zmień status** — `Nowe → Opłacone → W druku → Wydrukowane → Wysłane → Dostarczone`
5. **Eksportuj CSV** — pobierz listę zamówień do Excela

### Statusy zamówień

| Status | Opis |
|---|---|
| 🔵 Nowe | Zamówienie złożone, czeka na płatność |
| 🟢 Opłacone | Płatność potwierdzona |
| 🟡 W druku | Plik wysłany na drukarkę |
| 🟣 Wydrukowane | Wydruk gotowy do wysyłki |
| 🔵 Wysłane | Paczka w drodze |
| 🟢 Dostarczone | Klient odebrał paczkę |
| 🔴 Anulowane | Zamówienie anulowane |

## 🏗️ Struktura projektu

```
druk3d-shop/
├── server.js           # Serwer Express
├── database.js         # SQLite (baza danych)
├── package.json
├── .env                # Konfiguracja (nie commituj!)
├── .env.example        # Szablon konfiguracji
├── routes/
│   ├── orders.js       # API zamówień
│   ├── payment.js      # Stripe płatności
│   └── admin.js        # Panel admina API
├── public/
│   ├── index.html      # Strona składania zamówień
│   ├── admin.html      # Panel admina
│   ├── css/
│   │   └── style.css
│   ├── js/
│   │   ├── app.js          # Logika strony zamówień
│   │   └── stl-parser.js   # Parser STL + kalkulator cen
│   └── uploads/        # Pliki STL klientów
└── data/
    └── orders.db       # Baza danych SQLite
```

## 🔒 Bezpieczeństwo

- Helmet.js — nagłówki bezpieczeństwa
- Sesje — uwierzytelnianie admina
- Walidacja plików — tylko dozwolone formaty
- Limit uploadu — max 100MB
- CSRF — Stripe webhook z weryfikacją podpisu

## 🌐 Deploy na produkcji

1. Ustaw `NODE_ENV=production`
2. Użyj reverse proxy (nginx/Caddy) z SSL
3. Zamień klucze Stripe na produkcyjne
4. Ustaw mocne hasło admina i SESSION_SECRET
5. Rozważ PM2 do zarządzania procesem:

```bash
npm install -g pm2
pm2 start server.js --name druk3d-shop
pm2 save
pm2 startup
```

## 📝 Licencja

Prywatne użytkowanie.

## 🔎 SEO (wg przewodnika Google „SEO – podstawy”)

- Unikalny `<title>`, metaopis, nagłówek H1 z opisem usługi i logiczna hierarchia H2/H3.
- Adres kanoniczny, `robots.txt` i `sitemap.xml` generowane z `BASE_URL` w `.env` — **na produkcji ustaw tam prawdziwą domenę** (np. `https://twoja-domena.pl`).
- `/index.html` i `/admin.html` przekierowują 301 na `/` i `/admin` (jeden adres URL dla każdej treści).
- Panel admina i API mają `noindex` (meta + nagłówek `X-Robots-Tag`).
- Po wdrożeniu dodaj witrynę do [Google Search Console](https://search.google.com/search-console) i prześlij mapę witryny.
