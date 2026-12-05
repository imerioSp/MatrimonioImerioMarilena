import { verifyToken } from '../lib/token.js';
import { getAllRsvps } from '../lib/storage.js';

function aggregateStats(rsvps) {
  const stats = {
    confermati: 0,
    accompagnatori: 0,
    declinati: 0,
    in_attesa: 0,
    scaduti: 0,
    totale_teste: 0,
    preferenze_alimentari_per_categoria: {},
    allergie_per_categoria: {},
    trasporto_richiesto_per_categoria: { si: 0, no: 0 },
    per_categoria: []
  };

  const prefMap = {};
  const allergieMap = {};
  const getStatus = (rsvp) => rsvp.response_status || rsvp.stato;

  for (const r of rsvps) {
    switch (getStatus(r)) {
      case 'confermato':
      case 'confirmed':
        stats.confermati++;
        stats.accompagnatori += r.accompagnatori || 0;
        break;
      case 'declinato':
      case 'declined':
        stats.declinati++;
        break;
      case 'pending':
      case 'in_attesa':
      case 'waiting':
        stats.in_attesa++;
        break;
      case 'scaduto':
      case 'expired':
        stats.scaduti++;
        break;
    }

    for (const pref of r.preferenze_alimentari || []) {
      if (!prefMap[pref]) {
        prefMap[pref] = { count: 0, nominativi: [] };
      }
      prefMap[pref].count++;
      prefMap[pref].nominativi.push({ nome: r.nome, email: r.email });
    }

    for (const all of r.allergie || []) {
      if (!allergieMap[all]) {
        allergieMap[all] = { count: 0, nominativi: [] };
      }
      allergieMap[all].count++;
      allergieMap[all].nominativi.push({ nome: r.nome, email: r.email });
    }

    if (r.trasporto_richiesto) {
      stats.trasporto_richiesto_per_categoria.si++;
    } else {
      stats.trasporto_richiesto_per_categoria.no++;
    }
  }

  stats.totale_teste = stats.confermati + stats.accompagnatori;
  stats.totale_rsvp = rsvps.length;
  stats.tasso_risposta = rsvps.length > 0
    ? Number(((stats.confermati + stats.declinati) / rsvps.length).toFixed(4))
    : 0;
  stats.preferenze_alimentari_per_categoria = prefMap;
  stats.allergie_per_categoria = allergieMap;

  stats.per_categoria = Object.entries(prefMap).map(([categoria, data]) => ({
    categoria,
    count: data.count,
    nominativi: data.nominativi
  }));

  return stats;
}

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  const token = authHeader.slice(7);
  const valid = await verifyToken(token);
  if (!valid) {
    return res.status(401).json({ error: 'Invalid token' });
  }

  try {
    const rsvps = await getAllRsvps();
    const stats = aggregateStats(rsvps);
    return res.status(200).json(stats);
  } catch (err) {
    console.error('Error aggregating RSVP stats:', err.message);
    return res.status(500).json({ error: 'Internal server error' });
  }
}
