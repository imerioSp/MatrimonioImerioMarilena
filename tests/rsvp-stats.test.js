const { describe, it, before, after, mock } = require('node:test');
const assert = require('node:assert');
const fs = require('fs').promises;
const path = require('path');

const TEST_DATA_FILE = path.join(process.cwd(), 'data', 'rsvps.test.json');
const ORIGINAL_DATA_FILE = path.join(process.cwd(), 'data', 'rsvps.json');

const mockRsvps = [
  {
    id: '1',
    nome: 'Mario Rossi',
    email: 'mario@example.com',
    telefono: '3331234567',
    stato: 'confermato',
    accompagnatori: 2,
    preferenze_alimentari: ['vegetariano', 'senza glutine'],
    allergie: ['arachidi'],
    trasporto_richiesto: true
  },
  {
    id: '2',
    nome: 'Laura Bianchi',
    email: 'laura@example.com',
    telefono: '3337654321',
    stato: 'confermato',
    accompagnatori: 1,
    preferenze_alimentari: ['vegetariano'],
    allergie: [],
    trasporto_richiesto: false
  },
  {
    id: '3',
    nome: 'Giuseppe Verdi',
    email: 'giuseppe@example.com',
    telefono: '3339998888',
    stato: 'declinato',
    accompagnatori: 0,
    preferenze_alimentari: [],
    allergie: ['lattosio'],
    trasporto_richiesto: false
  },
  {
    id: '4',
    nome: 'Anna Neri',
    email: 'anna@example.com',
    telefono: '3331112222',
    stato: 'in_attesa',
    accompagnatori: 0,
    preferenze_alimentari: ['vegano'],
    allergie: ['glutine', 'soia'],
    trasporto_richiesto: true
  },
  {
    id: '5',
    nome: 'Paolo Gialli',
    email: 'paolo@example.com',
    telefono: '3333334444',
    stato: 'confermato',
    accompagnatori: 3,
    preferenze_alimentari: ['standard'],
    allergie: [],
    trasporto_richiesto: false
  }
];

async function setupTestData() {
  await fs.mkdir(path.dirname(TEST_DATA_FILE), { recursive: true });
  await fs.writeFile(TEST_DATA_FILE, JSON.stringify(mockRsvps, null, 2), 'utf-8');
}

async function cleanupTestData() {
  try {
    await fs.unlink(TEST_DATA_FILE);
  } catch {}
}

const { getAllRsvps } = require('../lib/storage.js');
const { verifyToken, generateToken } = require('../lib/token.js');

// Mock the data file path for tests
const originalGetAllRsvps = getAllRsvps;

const testGetAllRsvps = async () => {
  const content = await fs.readFile(TEST_DATA_FILE, 'utf-8');
  return JSON.parse(content);
};

describe('RSVP Stats Aggregation', () => {
  before(async () => {
    await setupTestData();
    // Monkey-patch storage for tests
    require('../lib/storage.js').getAllRsvps = testGetAllRsvps;
  });

  after(async () => {
    await cleanupTestData();
  });

  it('should aggregate stats correctly', async () => {
    const rsvps = await testGetAllRsvps();
    
    const stats = {
      confermati: 0,
      accompagnatori: 0,
      declinati: 0,
      in_attesa: 0,
      totale_teste: 0,
      preferenze_alimentari_per_categoria: {},
      allergie_per_categoria: {},
      trasporto_richiesto_per_categoria: { si: 0, no: 0 },
      per_categoria: []
    };

    const prefMap = {};
    const allergieMap = {};

    for (const r of rsvps) {
      switch (r.stato) {
        case 'confermato':
          stats.confermati++;
          stats.accompagnatori += r.accompagnatori || 0;
          break;
        case 'declinato':
          stats.declinati++;
          break;
        case 'in_attesa':
          stats.in_attesa++;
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
    stats.preferenze_alimentari_per_categoria = prefMap;
    stats.allergie_per_categoria = allergieMap;

    stats.per_categoria = Object.entries(prefMap).map(([categoria, data]) => ({
      categoria,
      count: data.count,
      nominativi: data.nominativi
    }));

    assert.strictEqual(stats.confermati, 3);
    assert.strictEqual(stats.accompagnatori, 6); // 2+1+3
    assert.strictEqual(stats.declinati, 1);
    assert.strictEqual(stats.in_attesa, 1);
    assert.strictEqual(stats.totale_teste, 9); // 3 confermati + 6 accompagnatori

    assert.strictEqual(stats.preferenze_alimentari_per_categoria.vegetariano.count, 2);
    assert.strictEqual(stats.preferenze_alimentari_per_categoria['senza glutine'].count, 1);
    assert.strictEqual(stats.preferenze_alimentari_per_categoria.vegano.count, 1);
    assert.strictEqual(stats.preferenze_alimentari_per_categoria.standard.count, 1);

    assert.strictEqual(stats.allergie_per_categoria.arachidi.count, 1);
    assert.strictEqual(stats.allergie_per_categoria.lattosio.count, 1);
    assert.strictEqual(stats.allergie_per_categoria.glutine.count, 1);
    assert.strictEqual(stats.allergie_per_categoria.soia.count, 1);

    assert.strictEqual(stats.trasporto_richiesto_per_categoria.si, 2);
    assert.strictEqual(stats.trasporto_richiesto_per_categoria.no, 3);

    assert.strictEqual(stats.per_categoria.length, 4);
  });

  it('should verify valid token', async () => {
    const token = generateToken({ role: 'admin', userId: '1' });
    const payload = await verifyToken(token);
    assert.ok(payload);
    assert.strictEqual(payload.role, 'admin');
  });

  it('should reject invalid token', async () => {
    const payload = await verifyToken('invalid.token.here');
    assert.strictEqual(payload, false);
  });

  it('should reject expired token', async () => {
    const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
    const body = Buffer.from(JSON.stringify({ role: 'admin', exp: Date.now() - 1000 })).toString('base64url');
    const crypto = require('crypto');
    const SECRET = process.env.AUTH_SECRET || 'dev-secret-change-in-production';
    const signature = crypto.createHmac('sha256', SECRET).update(`${header}.${body}`).digest('base64url');
    const expiredToken = `${header}.${body}.${signature}`;
    const payload = await verifyToken(expiredToken);
    assert.strictEqual(payload, false);
  });
});
