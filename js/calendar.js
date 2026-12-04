/**
 * Sezione calendario: genera ICS nel browser e apre solo URL di template
 * (Google Calendar, Outlook). Nessuna fetch e nessun dato personale inviato.
 */
function initCalendarSection() {
  const root = document.getElementById("calendario");
  if (!root || typeof WeddingIcs === "undefined" || typeof WEDDING_EVENTS === "undefined") {
    return;
  }

  const statusEl = document.getElementById("calendarStatus");
  const reminderInputs = root.querySelectorAll('input[name="calendarReminder"]');

  function selectedReminders() {
    const selected = [];
    reminderInputs.forEach((input) => {
      if (input.checked && input.value) {
        selected.push({ trigger: input.value });
      }
    });
    return selected;
  }

  function eventById(id) {
    return WEDDING_EVENTS.find((event) => event.id === id);
  }

  function announce(message) {
    if (!statusEl) return;
    statusEl.textContent = "";
    // Forza l'annuncio anche se il testo è uguale alla volta precedente
    window.setTimeout(() => {
      statusEl.textContent = message;
    }, 20);
  }

  function downloadIcs(event) {
    const ics = WeddingIcs.buildCalendar(event, { reminders: selectedReminders() });
    const blob = new Blob([ics], { type: "text/calendar;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = event.id + "-imerio-marilena.ics";
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  root.querySelectorAll("[data-calendar-action]").forEach((control) => {
    const action = control.getAttribute("data-calendar-action");
    const ev = eventById(control.getAttribute("data-event-id"));
    if (ev && action === "google") {
      control.setAttribute("href", WeddingIcs.googleTemplateUrl(ev));
    } else if (ev && action === "outlook") {
      control.setAttribute("href", WeddingIcs.outlookTemplateUrl(ev));
    }

    control.addEventListener("click", (e) => {
      const action = control.getAttribute("data-calendar-action");
      const event = eventById(control.getAttribute("data-event-id"));
      if (!event) return;

      if (action === "google" || action === "outlook") {
        const href =
          action === "google"
            ? WeddingIcs.googleTemplateUrl(event)
            : WeddingIcs.outlookTemplateUrl(event);
        control.setAttribute("href", href);
        announce(
          "Apro il modello di " +
            (action === "google" ? "Google Calendar" : "Outlook") +
            " per " +
            event.kind.toLowerCase() +
            ". Puoi ripetere l'operazione per l'altro evento."
        );
        return;
      }

      e.preventDefault();
      downloadIcs(event);
      const client = action === "apple" ? "Apple Calendar (file ICS)" : "il file ICS";
      announce(
        "Ho preparato " +
          client +
          " per " +
          event.kind.toLowerCase() +
          ". Puoi ripetere l'operazione per l'altro evento."
      );
    });
  });
}
