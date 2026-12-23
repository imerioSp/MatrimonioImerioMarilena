# Sito del matrimonio · 9 ottobre 2027

Sito one-page del matrimonio, pensato per gli ospiti: programma, location, ospitalità, come arrivare, calendario, regalo, FAQ e conferma RSVP.
È un sito statico (HTML, CSS e JavaScript puri, senza framework) pubblicato su GitHub Pages, con le funzioni serverless per le RSVP su Vercel.

## Che cos'è

- **Una sola pagina** (`index.html`) con sezioni ancorate e menu di navigazione.
- **Nessun build step**: i file si servono così come sono. Non serve npm per il sito; npm serve solo per i test dell'API RSVP.
- **Installabile come app** (PWA): manifest, service worker e icone. Su Android/desktop compare "Installa"; su iPhone si usa *Condividi → Aggiungi alla schermata Home*.
- **RSVP** salvate in un archivio privato su Vercel Blob, esportabili in Excel e consultabili da una pagina admin protetta.

## Architettura

```text
Ospite
  │
  ├── Sito statico (GitHub Pages) ── HTML + CSS + JS
  │        │
  │        └── POST /api/rsvp ──────────┐
  │                                     ▼
  └── Funzioni Vercel ──────────► Vercel Blob (dati privati)
           │                           │
           ├── email di notifica ◄─────┘
           └── /admin + /api/rsvp-admin (protetti da codice)
```

Il sito statico e le funzioni sono due deploy separati: GitHub Pages serve la pagina, Vercel serve solo la cartella `vercel/` (API e pagina admin).

## Stack

| Parte | Tecnologia |
|---|---|
| Pagina | HTML5, CSS3, JavaScript ES5/ES6 senza framework |
| Font | file locali `.woff2` (nessuna richiesta a Google Fonts) |
| API RSVP | Node.js su Vercel Functions (`api/*.js`) |
| Archivio | Vercel Blob privato (JSON + file Excel) |
| Email | Resend |
| App | Web App Manifest + Service Worker |
| Test | `node --test`, jsdom, script Python/Node di validazione |

## Struttura del progetto

```text
sito-matrimonio/
├── index.html                  # Tutta la pagina: sezioni, form RSVP, FAQ
├── css/
│   ├── fonts.css               # @font-face dei font locali
│   ├── style.css               # Stile principale, variabili e responsive
│   └── a11y.css                # Regole additive di accessibilità e microcopy
├── js/
│   ├── main.js                 # CONFIG, countdown, menu, schede, mappe, FAQ, PWA
│   ├── rsvp.js                 # Validazione e invio del modulo RSVP
│   ├── events-config.js        # Dati dell'evento per il calendario
│   ├── ics.js                  # Generazione del file ICS (RFC 5545)
│   └── calendar.js             # Sezione "Aggiungi al calendario"
├── assets/
│   ├── fonts/                  # Font variabili woff2
│   └── img/                    # Logo, favicon, icone PWA, anteprima social
├── tests/                      # Validazione HTML e ICS
├── vercel/                     # Progetto Vercel: API RSVP e pagina admin
│   ├── api/                    # Endpoint serverless
│   ├── lib/                    # Validazione, storage, Excel, email, auth
│   ├── tests/                  # Test unitari e front-end (Node + jsdom)
│   └── .env.example            # Variabili d'ambiente richieste (senza valori)
├── manifest.webmanifest        # Metadati dell'app installabile
├── sw.js                       # Service worker (cache offline)
├── .nojekyll                   # Disattiva Jekyll su GitHub Pages
└── README.md
```

## Le sezioni della pagina

| Sezione | Ancora | Contenuto |
|---|---|---|
| Hero | `#top` | Nomi, data, luogo, countdown live, inviti all'azione |
| Programma | `#programma` | Orari di cerimonia e ricevimento |
| Location | `#location` | Schede con mappa (Chiesa, Palazzo Belvedere, Chiostro) |
| Ospitalità | `#ospitalita` | Camere al Chiostro San Francesco |
| Come arrivare | `#come-arrivare` | Schede per auto, treno, aereo e navetta |
| Calendario | `#calendario` | Download ICS e link Google Calendar |
| RSVP | `#rsvp` | Modulo di conferma presenza |
| Regalo | `#regalo` | Pensiero degli sposi |
| FAQ & Info | `#faq` | Domande frequenti a fisarmonica |
| Footer | — | Riferimenti e link |

Il menu mobile si apre con il pulsante in alto, si chiude con Esc o toccando un link, e il pulsante "Conferma" resta fisso in basso finché non si arriva alla sezione RSVP.

## Design e CSS

- `css/style.css` contiene tutto: variabili colore e tipografia in `:root`, layout, componenti e media query (i breakpoint principali sono 1120, 900, 760, 640 e 480 px).
- La palette (avorio, pesca, ceralacca, oro) è definita come variabili CSS: per cambiare i colori basta modificare `:root`.
- `css/a11y.css` viene caricato dopo e contiene solo aggiunte per contrasto, focus visibile, aree toccabili e `prefers-reduced-motion`.
- I font sono locali, dichiarati in `css/fonts.css`: nessuna dipendenza esterna e nessun cookie di terze parti.

## JavaScript

| File | Responsabilità |
|---|---|
| `js/main.js` | Oggetto `CONFIG`, menu e header, countdown, animazioni allo scroll, schede location e trasporti, CTA mobile, mappe caricate solo al tocco, FAQ, deep link, registrazione del service worker |
| `js/rsvp.js` | Validazione del modulo, messaggi di errore accessibili, blocco del doppio invio, riepilogo, invio a Vercel (o Formspree), pulsanti WhatsApp/email |
| `js/events-config.js` | Titolo, data, luogo e descrizione dell'evento da calendario |
| `js/ics.js` | Costruisce il file ICS con timezone Europe/Rome e promemoria |
| `js/calendar.js` | Collega la sezione calendario: download ICS e link Google Calendar |

L'ordine di caricamento in `index.html` conta: `main.js` usa le funzioni definite in `rsvp.js` e `calendar.js`, quindi queste vengono caricate prima della chiusura del body.

## Personalizzazione

### 1. Configurazione centrale

In `js/main.js`, all'inizio:

```js
const CONFIG = {
  weddingDateISO: "2027-10-09T15:00:00+02:00", // data del countdown
  whatsappNumber: "",   // numero internazionale, solo cifre (senza +)
  emailAddress: "",     // indirizzo per il pulsante email
  rsvpEndpoint: "https://…/api/rsvp", // se vuoto: il modulo resta solo locale
  formspreeEndpoint: "" // alternativa usata solo se rsvpEndpoint è vuoto
};
```

- Se `rsvpEndpoint` è vuoto, il modulo non invia nulla: mostra il riepilogo da copiare e i pulsanti WhatsApp/email (se configurati).
- `whatsappNumber` e `emailAddress` servono solo ai pulsanti manuali.

### 2. Dati dell'evento

In `js/events-config.js`: titolo, inizio/fine, luogo e descrizione. Lo stesso evento alimenta sia il file ICS sia il link Google Calendar.

### 3. Contenuti e segnaposti

I testi stanno direttamente in `index.html`. I dati ancora da definire sono evidenziati con:

```html
<mark class="placeholder">[DATA]</mark>
```

Sono volutamente visibili: cercare `placeholder` nel file per trovarli tutti. Quando arriva un dato, sostituire il `<mark>` con il testo definitivo.

### 4. Immagini

- `assets/img/logo-im.png`: monogramma usato nell'hero.
- `favicon.png`, `apple-touch-icon.png`, `icon-192/512.png`, `icon-maskable-192/512.png`: icone browser e PWA.
- `og-cover.jpg` (1200×630): anteprima quando il link viene condiviso su WhatsApp o social.
- Le foto delle location non sono presenti: `assets/img/README.txt` spiega come aggiungerle.

### 5. Font e colori

- Font: sostituire i `.woff2` in `assets/fonts/` e le dichiarazioni in `css/fonts.css`.
- Colori: modificare le variabili in `:root` dentro `css/style.css`.

## Modulo RSVP e API

### Flusso lato ospite

1. L'ospite compila nome, presenza, adulti/bambini, menu, allergie, hotel ed eventuali note.
2. `js/rsvp.js` valida i campi, mostra gli errori vicino a ciascun campo e porta il focus sul primo errore.
3. Se `rsvpEndpoint` è configurato, invia un JSON a `POST /api/rsvp`; altrimenti prepara il riepilogo.
4. In caso di successo l'ospite vede la conferma; in caso di errore può riprovare o copiare il riepilogo.

Il modulo include un campo esca (honeypot `website`): se viene compilato, la richiesta viene ignorata come se fosse spam.

### Endpoint

| Metodo | Percorso | A cosa serve | Accesso |
|---|---|---|---|
| `POST` | `/api/rsvp` | Salva una conferma e invia l'email di notifica | Pubblico, solo dall'origine del sito |
| `GET` | `/api/rsvp-export` | Scarica il file Excel | Token `EXPORT_TOKEN` (query o Bearer) |
| `GET` | `/admin` | Pagina per consultare ed eliminare le conferme | Codice di accesso |
| `GET` | `/api/rsvp-admin` | Elenco delle conferme | Bearer token |
| `DELETE` | `/api/rsvp-admin?id=…` | Elimina una conferma | Bearer token |

### Variabili d'ambiente (Vercel)

Elencate in `vercel/.env.example`, senza valori:

| Variabile | Uso |
|---|---|
| `ALLOWED_ORIGIN` | Origine del sito autorizzata a inviare RSVP (CORS) |
| `RESEND_API_KEY` | Chiave API per inviare l'email di notifica |
| `RESEND_FROM` | Mittente dell'email |
| `NOTIFY_EMAIL` | Destinatario delle notifiche |
| `BLOB_READ_WRITE_TOKEN` | Token dello store Vercel Blob privato |
| `EXPORT_TOKEN` | Codice lungo per export Excel e area admin |
| `PUBLIC_BASE_URL` | URL pubblico delle funzioni, per il link nell'email |

Le variabili reali si impostano nel progetto Vercel: non vanno mai committate. `vercel/.env` è in `.gitignore`.

### Dove finiscono i dati

- Archivio JSON privato: `rsvp/submissions.json` su Vercel Blob.
- Foglio Excel generato: `rsvp/rsvp-matrimonio.xlsx` sullo stesso store.
- Nessun dato viene salvato nel browser dell'ospite, tranne l'ultima bozza del riepilogo in `localStorage`.

Protezioni già presenti: validazione e limiti di lunghezza, limite dimensione richiesta (20 KB), rate limit (5 invii ogni 10 minuti per IP), CORS ristretto all'origine del sito, honeypot, export e admin protetti da token.

## PWA (app installabile)

- `manifest.webmanifest`: nome, colori, `display: standalone`, icone normali e maskable.
- `sw.js`: precache degli asset principali, cache-first per CSS/JS/font/immagini e network-first per `index.html`; le chiamate `/api/` non vengono mai intercettate, così le RSVP restano sempre online.
- `js/main.js` registra il service worker solo su HTTPS o localhost, senza bloccare la pagina se non è supportato.
- Dopo una modifica ai file in cache, aggiornare `CACHE_NAME` in `sw.js` per forzare il rinnovo.

## Test

### Sito

```bash
python3 -m pip install -r tests/requirements.txt
python3 tests/validate-html.py   # ID unici e integrità del markup
node tests/validate-ics.js      # genera e valida i file ICS
```

### API RSVP

```bash
cd vercel
npm ci
npm test
```

I test coprono validazione, storage, Excel, email, auth, pagina admin e comportamento front-end con jsdom.

## Avvio in locale

Il sito non richiede build:

```bash
python3 -m http.server 8080
# poi aprire http://localhost:8080
```

Servirlo con un server HTTP (non aprendo `index.html` come file) serve per il service worker e per i percorsi relativi. Le funzioni `/api/` non girano in locale con questo comando: per l'invio reale il modulo punta all'endpoint configurato in `CONFIG.rsvpEndpoint`. Per sviluppare l'API si usa il progetto Vercel (`vercel dev`), con le variabili d'ambiente impostate.

## Deploy

1. **Sito statico**: GitHub Pages pubblica il contenuto di `main`. Il file `.nojekyll` evita l'elaborazione Jekyll. URL attuale: `https://<utente>.github.io/<repo>/`.
2. **API**: Vercel con radice del progetto `vercel/`. Le variabili d'ambiente si impostano lì. Al merge su `main` il deploy parte automaticamente; lo stato è visibile su Vercel.

Regola del progetto: nessun merge o deploy senza check verdi e senza l'ok richiesto.

## Accessibilità e privacy

- HTML semantico, skip link, focus visibile, messaggi di errore collegati ai campi (`aria-describedby`, `aria-invalid`), ruoli e `aria-live` sul risultato del modulo.
- Contrasto verificato per testo e focus; animazioni disattivabili con `prefers-reduced-motion`.
- Font locali e mappe Google caricate solo al tocco: meno richieste di terze parti.
- Le immagini informative hanno alt; quelle decorative hanno `alt` vuoto.
- I dati RSVP sono su storage privato e raggiungibili solo con token.

## Manutenzione rapida

- [ ] Aggiornare date e contenuti segnaposti in `index.html`.
- [ ] Controllare `CONFIG.weddingDateISO` e `js/events-config.js` se cambiano data o orari.
- [ ] Sostituire le icone e `og-cover.jpg` se cambia l'identità visiva.
- [ ] Incrementare `CACHE_NAME` in `sw.js` dopo modifiche agli asset in cache.
- [ ] Eseguire i test del sito e dell'API prima di aprire una pull request.
- [ ] Verificare su mobile reale (iPhone e Android) dopo ogni modifica di stile.
