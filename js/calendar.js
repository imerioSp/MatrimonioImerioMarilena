/**
 * Sezione calendario: un solo evento, aperto su Google Calendar
 * oppure scaricato come ICS per Apple Calendar.
 * I promemoria ICS (1 settimana e 1 giorno prima) sono fissi.
 * Nessuna fetch e nessun dato personale inviato.
 */
function initCalendarSection() {
  const root = document.getElementById("calendario");
  if (!root || typeof WeddingIcs === "undefined" || typeof WEDDING_EVENTS === "undefined") {
    return;
  }

  const event = WEDDING_EVENTS[0];
  if (!event) return;

  const statusEl = document.getElementById("calendarStatus");
  const reminders = [{ trigger: "-P7D" }, { trigger: "-P1D" }];

  function announce(message) {
    if (!statusEl) return;
    statusEl.textContent = "";
    window.setTimeout(() => {
      statusEl.textContent = message;
    }, 20);
  }

  function downloadIcs() {
    const ics = WeddingIcs.buildCalendar(event, { reminders });
    const blob = new Blob([ics], { type: "text/calendar;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "matrimonio-imerio-marilena.ics";
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  root.querySelectorAll("[data-calendar-action]").forEach((control) => {
    const action = control.getAttribute("data-calendar-action");
    if (action === "google") {
      // All'init l'href statico di index.html (fallback senza JS) viene
      // riallineato ai dati correnti di WEDDING_EVENTS.
      control.setAttribute("href", WeddingIcs.googleTemplateUrl(event));
    }

    control.addEventListener("click", (e) => {
      if (action === "google") {
        // L'href è già stato impostato all'init: senza JS resta quello statico
        // di index.html. Qui si copre solo il caso in cui manchi del tutto.
        if (!control.getAttribute("href")) {
          control.setAttribute("href", WeddingIcs.googleTemplateUrl(event));
        }
        announce("Apro il modello di Google Calendar per il matrimonio.");
        return;
      }

      if (action === "apple") {
        e.preventDefault();
        downloadIcs();
        announce("Ho preparato il file ICS per Apple Calendar.");
      }
    });
  });
}
