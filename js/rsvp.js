/**
 * Modulo RSVP digitale completo - Gestione validazione, invio fetch, accessibilità e null-guard
 */
(function() {
  function escapeHtml(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }

  function initRsvpForm() {
    const form = document.getElementById("rsvpForm");
    if (!form) return;

    const attendanceRadios = form.querySelectorAll('input[name="attendance"]');
    const attendanceDetails = document.getElementById("attendanceDetails");
    const childrenCount = document.getElementById("childrenCount");
    const childrenAgesWrap = document.getElementById("childrenAgesWrap");
    const childrenAgesGrid = document.getElementById("childrenAgesGrid");
    const statusEl = document.getElementById("formStatus");
    const errorEl = document.getElementById("rsvpError") || statusEl;
    const resultBox = document.getElementById("rsvpResult");
    const summaryPreview = document.getElementById("summaryPreview");
    const btnWA = document.getElementById("btnSendWhatsApp");
    const btnEmail = document.getElementById("btnSendEmail");
    const btnCopy = document.getElementById("btnCopySummary");
    const guestName = document.getElementById("guestName");
    const dietary = document.getElementById("dietary");
    const dietaryNotesWrap = document.getElementById("dietaryNotesWrap");
    const dietaryNotes = document.getElementById("dietaryNotes");

    if (attendanceRadios.length) {
      attendanceRadios.forEach((radio) => {
        radio.addEventListener("change", () => {
          const checked = form.querySelector('input[name="attendance"]:checked');
          const attending = checked ? checked.value.startsWith("Sì") : false;
          if (attendanceDetails) {
            attendanceDetails.classList.toggle("hidden", !attending);
          }
        });
      });
    }

    if (childrenCount && childrenAgesGrid && childrenAgesWrap) {
      childrenCount.addEventListener("change", () => {
        const count = parseInt(childrenCount.value, 10) || 0;
        childrenAgesGrid.innerHTML = "";
        childrenAgesWrap.classList.toggle("hidden", count === 0);

        for (let i = 1; i <= count; i++) {
          const wrap = document.createElement("div");
          wrap.className = "child-age-item";
          const label = document.createElement("label");
          label.htmlFor = `childAge_${i}`;
          label.textContent = `Età bambino ${i}`;
          const input = document.createElement("input");
          input.type = "text";
          input.id = `childAge_${i}`;
          input.name = `childAge_${i}`;
          input.placeholder = `es. 4 anni`;
          input.setAttribute("aria-label", `Età del bambino ${i}`);
          wrap.appendChild(label);
          wrap.appendChild(input);
          childrenAgesGrid.appendChild(wrap);
        }
      });
    }

    if (dietary && dietaryNotesWrap) {
      dietary.addEventListener("change", () => {
        const isOther = dietary.value === "altre";
        dietaryNotesWrap.classList.toggle("hidden", !isOther);
        if (dietaryNotes) {
          if (isOther) dietaryNotes.setAttribute("required", "true");
          else dietaryNotes.removeAttribute("required");
        }
      });
    }

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (statusEl) statusEl.textContent = "";
      if (errorEl) errorEl.textContent = "";

      const nameVal = guestName ? guestName.value.trim() : "";
      if (!nameVal) {
        if (guestName) {
          guestName.setAttribute("aria-invalid", "true");
          guestName.focus();
        }
        if (errorEl) errorEl.textContent = "Per favore inserisci nome e cognome.";
        return;
      } else if (guestName) {
        guestName.removeAttribute("aria-invalid");
      }

      const checkedAttendance = form.querySelector('input[name="attendance"]:checked');
      if (!checkedAttendance) {
        if (errorEl) errorEl.textContent = "Seleziona se parteciperai o meno.";
        return;
      }

      const attendance = checkedAttendance.value;
      const attending = attendance.startsWith("Sì");
      const adults = document.getElementById("adultsCount")?.value || "1";
      const children = parseInt(childrenCount?.value, 10) || 0;

      let childAgeErrors = false;
      const ages = [];
      if (attending && children > 0 && childrenAgesGrid) {
        const ageInputs = childrenAgesGrid.querySelectorAll("input");
        ageInputs.forEach((el, idx) => {
          const val = el.value.trim();
          if (!val) {
            childAgeErrors = true;
            el.setAttribute("aria-invalid", "true");
          } else {
            el.removeAttribute("aria-invalid");
            ages.push(`Bambino ${idx + 1}: ${val}`);
          }
        });
      }

      if (childAgeErrors) {
        if (errorEl) errorEl.textContent = "Inserisci l'età per tutti i bambini partecipanti.";
        return;
      }

      const dietaryVal = dietary ? dietary.value : "Nessuna";
      const dietaryNotesVal = dietaryNotes ? dietaryNotes.value.trim() : "";
      if (attending && dietaryVal === "altre" && !dietaryNotesVal) {
        if (dietaryNotes) {
          dietaryNotes.setAttribute("aria-invalid", "true");
          dietaryNotes.focus();
        }
        if (errorEl) errorEl.textContent = "Specifica le tue esigenze alimentari nel campo note/allergie.";
        return;
      } else if (dietaryNotes) {
        dietaryNotes.removeAttribute("aria-invalid");
      }

      const allergies = document.getElementById("allergies")?.value.trim() || "Nessuna";
      const hotelEl = form.querySelector('input[name="hotel"]:checked');
      const hotel = hotelEl ? hotelEl.value : "Non specificato";
      const notes = document.getElementById("notes")?.value.trim() || "";

      const lines = [
        "RSVP Matrimonio Imerio & Marilena (9 ottobre 2027)",
        "--------------------------------------------------",
        `Ospite/i: ${escapeHtml(nameVal)}`,
        `Presenza: ${escapeHtml(attendance)}`
      ];

      if (attending) {
        lines.push(`Adulti: ${escapeHtml(adults)}`);
        lines.push(`Bambini: ${children}${ages.length ? " (" + ages.join(", ") + ")"
