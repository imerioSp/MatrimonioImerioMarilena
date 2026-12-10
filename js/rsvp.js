/**
 * Modulo RSVP: validazione accessibile, riepilogo, invio opzionale alla
 * funzione Vercel (CONFIG.rsvpEndpoint) o a Formspree, e pulsanti
 * WhatsApp/Email di riserva.
 *
 * Accessibilità:
 * - ogni errore sta sotto il campo, collegato con aria-describedby;
 * - aria-invalid viene messo all'invio e tolto appena si corregge;
 * - il focus va sul primo campo errato, il sommario errori è role="alert";
 * - un solo invio alla volta (niente doppia conferma);
 * - a invio riuscito o fallito il pannello riepilogo riceve il focus.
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
  const errorsSummary = document.getElementById("formErrors");
  const resultBox = document.getElementById("rsvpResult");
  const resultTitle = document.getElementById("rsvpResultTitle");
  const summaryPreview = document.getElementById("summaryPreview");
  const btnWA = document.getElementById("btnSendWhatsApp");
  const btnEmail = document.getElementById("btnSendEmail");
  const btnCopy = document.getElementById("btnCopySummary");
  const submitBtn = form.querySelector('button[type="submit"]');
  const guestNameEl = document.getElementById("guestName");
  const adultsCountEl = document.getElementById("adultsCount");

  const fieldErrors = {
    guestName: document.getElementById("guestNameError"),
    attendance: document.getElementById("attendanceError"),
    adultsCount: document.getElementById("adultsCountError")
  };

  // Guardie contro il doppio invio.
  let submitting = false;
  let sent = false;

  function reduceMotion() {
    return (
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    );
  }

  function setStatus(message) {
    if (statusEl) statusEl.textContent = message;
  }

  function setFieldError(key, message) {
    const el = fieldErrors[key];
    if (!el) return;
    if (message) {
      el.textContent = message;
      el.hidden = false;
    } else {
      el.textContent = "";
      el.hidden = true;
    }
  }

  function setInvalid(control, invalid) {
    if (!control) return;
    if (invalid) control.setAttribute("aria-invalid", "true");
    else control.removeAttribute("aria-invalid");
  }

  function clearErrors() {
    Object.keys(fieldErrors).forEach((key) => setFieldError(key, ""));
    setInvalid(guestNameEl, false);
    attendanceRadios.forEach((radio) => setInvalid(radio, false));
    setInvalid(adultsCountEl, false);
    if (errorsSummary) {
      errorsSummary.hidden = true;
      errorsSummary.replaceChildren();
    }
  }

  /** Restituisce l'elenco dei problemi: { control, message, field }. */
  function validate() {
    clearErrors();
    const problems = [];

    const name = guestNameEl ? guestNameEl.value.trim() : "";
    if (!name) {
      setFieldError("guestName", "Manca il nome: scrivete nome e cognome (o della famiglia).");
      setInvalid(guestNameEl, true);
      problems.push({
        field: "guestName",
        control: guestNameEl,
        message: "Nome e cognome: manca il nome."
      });
    }

    const checked = form.querySelector('input[name="attendance"]:checked');
    if (!checked) {
      setFieldError("attendance", "Scegliete se parteciperete o no: è il primo passo per inviare.");
      attendanceRadios.forEach((radio) => setInvalid(radio, true));
      problems.push({
        field: "attendance",
        control: attendanceRadios[0],
        message: "Parteciperete? Scegliete una delle due opzioni."
      });
    }

    const attending = checked ? checked.value.startsWith("Sì") : false;
    if (attending && adultsCountEl && !adultsCountEl.value) {
      setFieldError("adultsCount", "Indicate quante persone adulte vengono, voi compresi.");
      setInvalid(adultsCountEl, true);
      problems.push({
        field: "adultsCount",
        control: adultsCountEl,
        message: "Numero adulti: indicate quante persone vengono."
      });
    }

    return problems;
  }

  function showSummary(problems) {
    if (!errorsSummary) return;
    if (!problems.length) {
      errorsSummary.hidden = true;
      errorsSummary.replaceChildren();
      return;
    }

    const title = document.createElement("p");
    title.className = "form-errors-title";
    title.textContent =
      problems.length === 1
        ? "C'è un campo da sistemare:"
        : `Ci sono ${problems.length} campi da sistemare:`;

    const list = document.createElement("ul");
    problems.forEach((problem) => {
      const item = document.createElement("li");
      item.textContent = problem.message;
      list.appendChild(item);
    });

    errorsSummary.replaceChildren(title, list);
    errorsSummary.hidden = false;
  }

  function renderResult(kind) {
    const badge = document.getElementById("rsvpResultBadge");
    const intro = document.getElementById("rsvpResultIntro");

    if (kind === "success") {
      if (badge) badge.textContent = "✓ Conferma registrata";
      if (resultTitle) resultTitle.textContent = "Grazie, abbiamo ricevuto la vostra conferma.";
      if (intro) {
        intro.textContent =
          "Se avete sbagliato qualcosa, inviateci il riepilogo qui sotto con WhatsApp o email: faremo fede all'ultima conferma ricevuta.";
      }
    } else if (kind === "error") {
      if (badge) badge.textContent = "Invio non riuscito: riepilogo pronto da inviare a mano";
      if (resultTitle) resultTitle.textContent = "Non siete riusciti a inviare la conferma";
      if (intro) {
        intro.textContent =
          "I vostri dati sono ancora nel riepilogo qui sotto. Controllate la connessione e riprovate, oppure copiate il riepilogo e inviatelo con uno dei pulsanti qui sotto.";
      }
    } else {
      if (badge) badge.textContent = "✓ Riepilogo pronto da inviare";
      if (resultTitle) resultTitle.textContent = "Grazie di cuore!";
      if (intro) intro.textContent = "Il riepilogo è pronto: potete copiarlo con il pulsante qui sotto.";
    }
  }

  function showResult(kind) {
    renderResult(kind);
    if (!resultBox) return;
    resultBox.classList.remove("hidden");
    if (resultTitle) resultTitle.focus({ preventScroll: true });
    resultBox.scrollIntoView({
      behavior: reduceMotion() ? "auto" : "smooth",
      block: "nearest"
    });
  }

  function lockSubmit() {
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = "Invio in corso…";
    }
    form.setAttribute("aria-busy", "true");
  }

  function unlockSubmit(label) {
    if (submitBtn) {
      submitBtn.disabled = false;
      submitBtn.textContent = label || "Invia la conferma";
    }
    form.removeAttribute("aria-busy");
  }

  // --- Presenza: mostra i dettagli solo per "sì" -------------------------
  attendanceRadios.forEach((radio) => {
    radio.addEventListener("change", () => {
      const checked = form.querySelector('input[name="attendance"]:checked');
      const attending = checked ? checked.value.startsWith("Sì") : false;
      if (attendanceDetails) attendanceDetails.classList.toggle("hidden", !attending);
      setFieldError("attendance", "");
      attendanceRadios.forEach((r) => setInvalid(r, false));
    });
  });

  // --- Età dei bambini ---------------------------------------------------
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

  // --- Pulizia degli errori appena si corregge ---------------------------
  if (guestNameEl) {
    guestNameEl.addEventListener("input", () => {
      if (guestNameEl.value.trim()) {
        setFieldError("guestName", "");
        setInvalid(guestNameEl, false);
      }
    });
  }
  if (adultsCountEl) {
    adultsCountEl.addEventListener("change", () => {
      setFieldError("adultsCount", "");
      setInvalid(adultsCountEl, false);
    });
  }

  // --- Invio ------------------------------------------------------------
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (submitting || sent) return;

    setStatus("");
    const problems = validate();
    showSummary(problems);
    if (problems.length) {
      const first = problems[0].control;
      if (first && typeof first.focus === "function") first.focus();
      return;
    }

    const guestName = guestNameEl ? guestNameEl.value.trim() : "";
    const checkedAttendance = form.querySelector('input[name="attendance"]:checked');
    const attendance = checkedAttendance ? checkedAttendance.value : "";
    const attending = attendance.startsWith("Sì");
    const adults = adultsCountEl?.value || "1";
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

    let resultKind = "summary";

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

      submitting = true;
      lockSubmit();
      setStatus("Invio in corso…");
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
          sent = true;
          resultKind = "success";
          if (submitBtn) submitBtn.textContent = "Conferma inviata";
          setStatus(data.message || "Grazie, la vostra conferma è stata registrata.");
        } else {
          resultKind = "error";
          setStatus(
            data.error ||
              data.message ||
              "Non siamo riusciti a registrare la conferma. Riprovate tra poco: se continua a non funzionare, copiate il riepilogo e inviatelo con i pulsanti qui sotto."
          );
          unlockSubmit("Riprova a inviare la conferma");
        }
      } catch {
        resultKind = "error";
        setStatus("Invio non riuscito: controllate la connessione e riprovate tra poco.");
        unlockSubmit("Riprova a inviare la conferma");
      } finally {
        submitting = false;
        form.removeAttribute("aria-busy");
      }
    } else if (typeof CONFIG !== "undefined" && CONFIG.formspreeEndpoint) {
      submitting = true;
      lockSubmit();
      setStatus("Invio automatico in corso…");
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
        if (res.ok) {
          sent = true;
          resultKind = "success";
          if (submitBtn) submitBtn.textContent = "Conferma inviata";
          setStatus("Conferma registrata automaticamente! Potete comunque inviarla anche su WhatsApp.");
        } else {
          resultKind = "error";
          setStatus("Usa uno dei pulsanti qui sotto per inviare la conferma.");
          unlockSubmit("Riprova a inviare la conferma");
        }
      } catch {
        resultKind = "error";
        setStatus("Usa uno dei pulsanti qui sotto per inviare la conferma.");
        unlockSubmit("Riprova a inviare la conferma");
      } finally {
        submitting = false;
        form.removeAttribute("aria-busy");
      }
    }

    showResult(resultKind);
  });

  // --- Copia del riepilogo ----------------------------------------------
  if (btnCopy && summaryPreview) {
    btnCopy.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(summaryPreview.textContent);
        btnCopy.textContent = "Copiato!";
        setStatus("Riepilogo copiato.");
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
