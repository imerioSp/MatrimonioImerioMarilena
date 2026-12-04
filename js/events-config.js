/**
 * Dati dell'evento per la sezione calendario.
 * Timezone: Europe/Rome
 *
 * L'orario di fine (16:15) non è stato indicato da Imerio: è quello
 * della cerimonia, preso dal programma (inizio della passeggiata
 * verso Palazzo Belvedere).
 */
var WEDDING_EVENTS = [
  {
    id: "matrimonio",
    uid: "matrimonio-2027-10-09@imeriosp.github.io",
    title: "Matrimonio di Imerio e Marilena",
    start: "2027-10-09T14:50:00",
    end: "2027-10-09T16:15:00",
    timezone: "Europe/Rome",
    location: "Chiesa di San Francesco d'Assisi al Vomero, Via Luca Giordano, 2, 80127 Napoli",
    description: [
      "Cerimonia nuziale di Imerio e Marilena.",
      "Vi chiediamo di prendere posto entro le 14:50.",
      "Chiesa di San Francesco d'Assisi al Vomero, Via Luca Giordano, 2, 80127 Napoli.",
      "Ricevimento a Palazzo Belvedere, Via Aniello Falcone, 122, 80127 Napoli.",
      "Dimora storica con terrazze panoramiche sul Golfo di Napoli."
    ].join("\n")
  }
];
