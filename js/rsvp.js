/**
 * Modulo RSVP: validazione, riepilogo, invio opzionale alla funzione Vercel
 * (CONFIG.rsvpEndpoint) o a Formspree, e pulsanti WhatsApp/Email.
 * Se rsvpEndpoint è vuoto, il comportamento resta quello attuale.
 */
function initRsvpForm() {
  const form = document.getElementById("rsvpForm");
  if (!form) return;

  const attendanceRadios = form.querySelectorAll('input[name="attendance"]');
  const attendanceDetails = document.getElementById("attendanceDetails");
  const childrenCount = document.getElementById("childrenCount");
  const childrenAgesWrap = document.getElementById("childrenAgesWrap");
  const childrenAgesGrid = document.getElementById("childrenAgesGrid");
  const statusEl = document.getElementById("formStatus");
  const resultBox = document.getElementById("rsvpResult");
  const summaryPreview = document.getElementById("summaryPreview");
  const btnWA = document.getElementById("btnSendWhatsApp");
  const btnEmail = document.getElementById("btnSendEmail");
  const btnCopy = document.getElementById("btnCopySummary");
  const submitBtn = form.querySelector('button[type="submit"]');

  function setStatus(message) {
    if (statusEl) statusEl.textContent = message;
  }

  attendanceRadios.forEach((radio) => {
    radio.addEventListener("change", () => {
      const checked = form.querySelector('input[name="attendance"]:checked');
      const attending = checked ? checked.value.startsWith("Sì") : false;
      if (attendanceDetails) {
        attendanceDetails.classList.toggle("hidden", !attending);
      }
    });
  });

  if (childrenCount && childrenAgesGrid && childrenAgesWrap) {
    childrenCount.addEventListener("change", () => {
      const count = parseInt(childrenCount.value, 10) || 0;
      childrenAgesGrid.innerHTML = "";
      childrenAgesWrap.classList.toggle("hidden", count === 0);

      for (let i = 1; i <= count; i++) {
        const input = document.createElement("input");
        input.type = "text";
        input.name = "childAge_" + i;
        input.id = "childAge_" + i;
        input.placeholder = `Età bambino ${i} (es. 4 anni)`;
        input.setAttribute("aria-label", `Età del bambino ${i}`);
        childrenAgesGrid.appendChild(input);
      }
    });
  }

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    setStatus("");

    const guestNameEl = document.getElementById("guestName");
    const guestName = guestNameEl ? guestNameEl.value.trim() : "";
    if (!guestName) {
      setStatus("Per favore inserite nome e cognome.");
      if (guestNameEl) guestNameEl.focus();
      return;
    }

    const checkedAttendance = form.querySelector('input[name="attendance"]:checked');
    if (!checkedAttendance) {
      setStatus("Selezionate se parteciperete o meno.");
      return;
    }

    const attendance = checkedAttendance.value;
    const attending = attendance.startsWith("Sì");
    const adults = document.getElementById("adultsCount")?.value || "1";
    const children = parseInt(childrenCount?.value, 10) || 0;
    const ageInputs = childrenAgesGrid
      ? Array.from(childrenAgesGrid.querySelectorAll("input"))
      : [];
    const ages = ageInputs
      .map((el, idx) => (el.value.trim() ? `Bambino ${idx + 1}: ${el.value.trim()}` : null))
      .filter(Boolean);
    const dietary = document.getElementById("dietary")?.value || "";
    const allergies = document.getElementById("allergies")?.value.trim() || "Nessuna";
    const hotelEl = form.querySelector('input[name="hotel"]:checked');
    const hotel = hotelEl ? hotelEl.value : "Non specificato";
    const notes = document.getElementById("notes")?.value.trim() || "";
    const honeypot = form.querySelector('input[name="website"]')?.value || "";

    const lines = [
      "RSVP Matrimonio Imerio & Marilena (9 ottobre 2027)",
      "--------------------------------------------------",
      `Ospite/i: ${guestName}`,
      `Presenza: ${attendance}`
    ];

    if (attending) {
      lines.push(`Adulti: ${adults}`);
      lines.push(`Bambini: ${children}${ages.length ? " (" + ages.join(", ") + ")" : ""}`);
      lines.push(`Menu: ${dietary}`);
      lines.push(`Allergie/Intolleranze: ${allergies}`);
      lines.push(`Hotel Chiostro San Francesco: ${hotel}`);
    }

    if (notes) {
      lines.push(`Note/Messaggio: ${notes}`);
    }

    const messageText = lines.join("\n");

    try {
      localStorage.setItem("rsvp_imerio_marilena_last", messageText);
    } catch (err) {
      // Ignora se storage non disponibile
    }

    if (summaryPreview) summaryPreview.textContent = messageText;
    if (btnWA && typeof CONFIG !== "undefined" && CONFIG.whatsappNumber) {
      btnWA.href = `https://wa.me/${CONFIG.whatsappNumber}?text=${encodeURIComponent(messageText)}`;
    }
    if (btnEmail && typeof CONFIG !== "undefined" && CONFIG.emailAddress) {
      btnEmail.href = `mailto:${CONFIG.emailAddress}?subject=${encodeURIComponent("RSVP Matrimonio - " + guestName)}&body=${encodeURIComponent(messageText)}`;
    }

    const rsvpEndpoint =
      typeof CONFIG !== "undefined" && CONFIG.rsvpEndpoint
        ? String(CONFIG.rsvpEndpoint).trim()
        : "";

    if (rsvpEndpoint) {
      const payload = {
        guestName,
        attendance,
        notes,
        website: honeypot
      };
      if (attending) {
        payload.adults = Number(adults);
        payload.children = children;
        payload.dietary = dietary;
        payload.allergies = allergies;
        payload.hotel = hotel;
        ageInputs.forEach((el, idx) => {
          payload["childAge_" + (idx + 1)] = el.value.trim();
        });
      }

      if (submitBtn) submitBtn.disabled = true;
      setStatus("Invio in corso...");
      try {
        const res = await fetch(rsvpEndpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify(payload)
        });
        let data = {};
        try {
          data = await res.json();
        } catch {
          data = {};
        }
        if (res.ok && data.ok !== false) {
          setStatus(data.message || "Grazie, la vostra conferma è stata registrata.");
          const intro = resultBox ? resultBox.querySelector(".result-intro") : null;
          if (intro) {
            intro.textContent =
              "La vostra conferma è stata inviata agli sposi. Potete comunque copiare il riepilogo con il pulsante qui sotto.";
          }
          const badge = resultBox ? resultBox.querySelector(".result-badge") : null;
          if (badge) badge.textContent = "✓ Conferma registrata";
        } else {
          setStatus(
            data.error || "Non è stato possibile inviare la conferma. Riprovate tra poco."
          );
          if (submitBtn) submitBtn.disabled = false;
          return;
        }
      } catch {
        setStatus(
          "Non è stato possibile inviare la conferma. Controllate la connessione e riprovate."
        );
        if (submitBtn) submitBtn.disabled = false;
        return;
      } finally {
        if (submitBtn) submitBtn.disabled = false;
      }
    } else if (typeof CONFIG !== "undefined" && CONFIG.formspreeEndpoint) {
      setStatus("Invio automatico in corso...");
      try {
        const res = await fetch(CONFIG.formspreeEndpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify({
            guestName,
            attendance,
            adults: attending ? adults : 0,
            children: attending ? children : 0,
            childrenAges: ages.join(", "),
            dietary: attending ? dietary : "-",
            allergies: attending ? allergies : "-",
            hotel: attending ? hotel : "-",
            notes
          })
        });
        setStatus(
          res.ok
            ? "Conferma registrata automaticamente! Puoi comunque inviarla anche su WhatsApp."
            : "Usa uno dei pulsanti qui sotto per inviare la conferma."
        );
      } catch {
        setStatus("Usa uno dei pulsanti qui sotto per inviare la conferma.");
      }
    }

    if (resultBox) {
      resultBox.classList.remove("hidden");
      resultBox.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  });

  if (btnCopy && summaryPreview) {
    btnCopy.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(summaryPreview.textContent);
        btnCopy.textContent = "Copiato!";
        setTimeout(() => {
          btnCopy.textContent = "Copia testo";
        }, 2000);
      } catch {
        btnCopy.textContent = "Seleziona e copia";
      }
    });
  }
}

/**
 * Accessibilità del modulo RSVP: aria-invalid sul nome mancante.
 * Listener separato e passivo: non blocca, non modifica e non invia nulla.
 */
function initRsvpA11y() {
  const form = document.getElementById("rsvpForm");
  const name = document.getElementById("guestName");
  if (!form || !name) return;

  const check = () => {
    if (name.value.trim()) name.removeAttribute("aria-invalid");
    else name.setAttribute("aria-invalid", "true");
  };
  form.addEventListener("submit", check);
  name.addEventListener("input", () => {
    if (name.value.trim()) name.removeAttribute("aria-invalid");
  });
}
