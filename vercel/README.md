# API RSVP (Vercel)

Funzioni serverless per salvare le conferme del modulo in un file Excel privato e avvisare gli sposi via email. Questa cartella è la radice del progetto Vercel: il sito statico resta su GitHub Pages e non va deployato da qui.

## Endpoint

- `POST /api/rsvp` — riceve la conferma (CORS solo da `https://imeriosp.github.io`)
- `GET /api/rsvp-export` — scarica il file Excel (query `token` oppure `Authorization: Bearer`)
- `GET /admin` — pagina riservata per consultare ed eliminare le conferme (il codice sta in sessionStorage)
- `GET /api/rsvp-admin` e `DELETE /api/rsvp-admin?id=...` — elenco ed eliminazione, con Bearer token

## Test in locale

```bash
cd vercel
npm ci
npm test
```

Il deploy su Vercel e le chiavi si fanno solo dopo l'ok degli sposi. Le variabili d'ambiente sono elencate in `.env.example` (senza valori).
