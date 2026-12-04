# Matrimonio Imerio & Marilena · 9 Ottobre 2027

Struttura del Progetto

```text
matrimonio-imerio-marilena/
├── index.html               # Pagina principale
├── css/
│   └── style.css            # Foglio di stile completo (responsive mobile e desktop)
├── js/
│   ├── main.js              # Countdown, mappe, tab trasporti, avvio moduli
│   ├── rsvp.js              # Modulo RSVP (riepilogo e invio)
│   ├── events-config.js     # Evento unico per la sezione calendario
│   ├── ics.js               # Generazione del file ICS (RFC 5545) nel browser
│   └── calendar.js          # Sezione "Aggiungi al calendario"
├── vercel/                  # Funzioni serverless RSVP (radice del progetto Vercel)
│   ├── api/                 # POST /api/rsvp e GET /api/rsvp-export
│   ├── lib/                 # Validazione, Excel, storage, email
│   └── tests/               # Test unitari di validazione e xlsx
├── tests/
│   ├── validate-html.py     # ID unici e integrità del markup
│   ├── validate-ics.js      # Genera gli ICS e li controlla
│   └── validate_ics.py      # Validazione con il pacchetto Python icalendar
├── assets/
│   └── img/
│       ├── logo-im.png      # Monogramma dorato IM (sfondo trasparente)
│       ├── favicon.png      # Icona per la scheda del browser
│       └── README.txt       # Istruzioni per aggiungere foto personali delle location
├── .nojekyll                # Disattiva Jekyll su GitHub Pages per un deploy pulito
├── .gitignore
└── README.md
```

## Test

```bash
python3 -m pip install -r tests/requirements.txt
python3 tests/validate-html.py
node tests/validate-ics.js
cd vercel && npm ci && npm test
```

