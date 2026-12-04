/**
 * Dati degli eventi per la sezione calendario.
 * Tutte le date, gli orari e i luoghi provengono dal sito (programma e location).
 * I campi mancanti nel repo sono segnati come PLACEHOLDER e vanno compilati.
 *
 * Timezone di tutti gli eventi: Europe/Rome
 */
var WEDDING_EVENTS = [
  {
    id: "cerimonia",
    uid: "cerimonia-2027-10-09@imeriosp.github.io",
    title: "Cerimonia di Imerio e Marilena",
    kind: "Cerimonia",
    // Fonte: location "Cerimonia · Ore 15:00" e programma "Sabato 9 ottobre · 15:00"
    start: "2027-10-09T15:00:00",
    // Fonte: programma, inizio della passeggiata verso Palazzo Belvedere
    end: "2027-10-09T16:15:00",
    endSource: "itinerario (inizio passeggiata verso Palazzo Belvedere, 16:15)",
    endPlaceholder: null,
    timezone: "Europe/Rome",
    location: "Chiesa di San Francesco d'Assisi al Vomero, Via Luca Giordano, 2, 80127 Napoli (NA)",
    description:
      "Cerimonia nuziale di Imerio e Marilena.\nVi chiediamo di prendere posto entro le 14:50.\nChiesa di San Francesco d'Assisi al Vomero, Via Luca Giordano, 2, 80127 Napoli."
  },
  {
    id: "ricevimento",
    uid: "ricevimento-2027-10-09@imeriosp.github.io",
    title: "Ricevimento di Imerio e Marilena",
    kind: "Ricevimento",
    // Fonte: location "Ricevimento · Ore 17:00" e programma "Sabato 9 ottobre · 17:00"
    start: "2027-10-09T17:00:00",
    // PLACEHOLDER: nel repo l'orario di fine non è indicato (FAQ: [ORARIO DI FINE]).
    // Non è stato inventato un orario. DTEND è omesso nel file ICS.
    end: null,
    endSource: null,
    endPlaceholder: "[ORARIO DI FINE RICEVIMENTO]",
    timezone: "Europe/Rome",
    location: "Palazzo Belvedere, Via Aniello Falcone, 122, 80127 Napoli (NA)",
    description:
      "Ricevimento di matrimonio di Imerio e Marilena a Palazzo Belvedere, Via Aniello Falcone, 122, 80127 Napoli.\nDimora storica con terrazze panoramiche sul Golfo di Napoli."
  }
];
