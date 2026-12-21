/**
 * Matrimonio Imerio & Marilena · 9 Ottobre 2027
 * Configurazione centrale e interazioni della pagina
 */
// Segna che JS è attivo: le animazioni .reveal partono solo con questa classe,
// così senza JS i contenuti restano visibili.
document.documentElement.classList.add("js");

const CONFIG = {
  weddingDateISO: "2027-10-09T15:00:00+02:00",
  whatsappNumber: "",
  emailAddress: "",
  // Endpoint della funzione Vercel (es. "https://PROGETTO.vercel.app/api/rsvp").
  // Se è vuoto, il modulo resta solo locale (riepilogo da copiare), come oggi.
  rsvpEndpoint: "https://matrimonio-rsvp.vercel.app/api/rsvp",
  // OPZIONALE: inserisci il tuo endpoint gratuito Formspree (es. "https://formspree.io/f/xxxxxxxx")
  // per ricevere automaticamente ogni RSVP via email oltre ai pulsanti WhatsApp/Email.
  // Usato solo se rsvpEndpoint è vuoto.
  formspreeEndpoint: ""
};

document.addEventListener("DOMContentLoaded", () => {
  initHeaderAndMenu();
  initCountdown();
  initScrollReveal();
  initLocationMedia();
  initTravelTabs();
  if (typeof initRsvpForm === "function") initRsvpForm();
  if (typeof initCalendarSection === "function") initCalendarSection();
  initMobileCta();
  if (typeof initRsvpA11y === "function") initRsvpA11y();
  initLazyMaps();
  initFaqAccordion();
  initInfoLinks();
  initDeepLinkHash();
  initServiceWorker();
});

/* 11. PWA: registro del service worker non bloccante.
   Se il browser non lo supporta (o non è HTTPS), il sito funziona normalmente. */
function initServiceWorker() {
  if (!("serviceWorker" in navigator)) return;
  const isSecure = location.protocol === "https:" || ["localhost", "127.0.0.1"].includes(location.hostname);
  if (!isSecure) return;

  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch(() => {
      // Nessun errore visibile: l'installazione è un extra, non un requisito.
    });
  });
}

/* 1. Navigazione & Menu Mobile */
function initHeaderAndMenu() {
  const header = document.getElementById("siteHeader");
  const toggle = document.getElementById("navToggle");
  const nav = document.getElementById("siteNav");

  window.addEventListener("scroll", () => {
    header.classList.toggle("scrolled", window.scrollY > 12);
  });

  if (toggle && nav) {
    const setMenu = (open) => {
      nav.classList.toggle("open", open);
      toggle.setAttribute("aria-expanded", String(open));
      toggle.setAttribute("aria-label", open ? "Chiudi menu" : "Apri menu");
    };

    toggle.addEventListener("click", () => setMenu(!nav.classList.contains("open")));

    nav.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => setMenu(false));
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && nav.classList.contains("open")) {
        setMenu(false);
        toggle.focus();
      }
    });

    document.addEventListener("click", (e) => {
      if (!nav.classList.contains("open")) return;
      if (nav.contains(e.target) || toggle.contains(e.target)) return;
      setMenu(false);
    });
  }
}

/* 2. Countdown Live al 9 Ottobre 2027 ore 15:00 */
function initCountdown() {
  const target = new Date(CONFIG.weddingDateISO).getTime();
  const daysEl = document.getElementById("cdDays");
  const hoursEl = document.getElementById("cdHours");
  const minsEl = document.getElementById("cdMinutes");

  function update() {
    const diff = target - Date.now();
    if (diff <= 0) {
      daysEl.textContent = "0";
      hoursEl.textContent = "00";
      minsEl.textContent = "00";
      return;
    }

    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
    const mins = Math.floor((diff / (1000 * 60)) % 60);

    daysEl.textContent = String(days);
    hoursEl.textContent = String(hours).padStart(2, "0");
    minsEl.textContent = String(mins).padStart(2, "0");
  }

  update();
  setInterval(update, 60000);
}

/* 3. Animazione comparsa allo scorrimento */
function initScrollReveal() {
  const items = document.querySelectorAll(".reveal");
  if (!("IntersectionObserver" in window)) {
    items.forEach((el) => el.classList.add("visible"));
    return;
  }

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("visible");
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.12 }
  );

  items.forEach((el) => observer.observe(el));
}

/* 4. Schede Location: Mappa (scheda Foto disattivata finché mancano le foto) + supporto foto reali */
function initLocationMedia() {
  document.querySelectorAll("[data-location]").forEach((card) => {
    const tabs = Array.from(card.querySelectorAll(".media-tab"));
    const key = card.dataset.location;
    setupTabs(
      tabs,
      (tab) => card.querySelector(`.media-panel[data-panel="${tab.dataset.target}"]`),
      "media-" + key,
      false
    );
  });

  // Gestione caricamento immagini reali in assets/img/ oppure da localStorage (anteprima locale)
  document.querySelectorAll(".location-photo").forEach((img) => {
    const key = img.dataset.photoKey;
    const saved = localStorage.getItem("wedding_photo_" + key);

    img.addEventListener("load", () => {
      img.classList.add("loaded");
    });

    img.addEventListener("error", () => {
      if (saved && img.src !== saved) {
        img.src = saved;
      } else {
        img.classList.remove("loaded");
      }
    });

    // Se l'immagine del repo è già caricata in cache
    if (img.complete && img.naturalWidth > 0) {
      img.classList.add("loaded");
    } else if (saved) {
      // Verifica se il file del repo manca; l'event handler error gestirà il fallback
    }
  });

  // Upload opzionale in locale per testare l'anteprima dal browser
  document.querySelectorAll(".local-photo-input").forEach((input) => {
    input.addEventListener("change", (event) => {
      const file = event.target.files?.[0];
      if (!file) return;
      const key = input.dataset.photoKey;
      const reader = new FileReader();
      reader.onload = () => {
        const dataUrl = reader.result;
        try {
          localStorage.setItem("wedding_photo_" + key, dataUrl);
        } catch (e) {
          // Ignora se l'immagine supera la quota di localStorage
        }
        const img = document.querySelector(`.location-photo[data-photo-key="${key}"]`);
        if (img) {
          img.src = dataUrl;
          img.classList.add("loaded");
        }
      };
      reader.readAsDataURL(file);
    });
  });
}

/* 5. Tab "Come Arrivare" */
function initTravelTabs() {
  const tabs = Array.from(document.querySelectorAll(".travel-tab"));
  setupTabs(tabs, (tab) => document.getElementById("travel-" + tab.dataset.travel), "travel", true);
}

/* Schede accessibili: role="tab", aria-selected, aria-controls, role="tabpanel",
   tabindex "roving" e frecce sinistra/destra, Home/Fine */
function setupTabs(tabs, panelFor, idPrefix, focusablePanels) {
  if (!tabs.length) return;

  tabs.forEach((tab, i) => {
    tab.id = tab.id || `${idPrefix}-tab-${i}`;
    tab.setAttribute("role", "tab");
    const panel = panelFor(tab);
    if (panel) {
      panel.id = panel.id || `${idPrefix}-panel-${i}`;
      panel.setAttribute("role", "tabpanel");
      panel.setAttribute("aria-labelledby", tab.id);
      if (focusablePanels) panel.tabIndex = 0;
      tab.setAttribute("aria-controls", panel.id);
    }
  });

  const select = (tab, moveFocus) => {
    tabs.forEach((t) => {
      const on = t === tab;
      t.classList.toggle("active", on);
      t.setAttribute("aria-selected", String(on));
      t.tabIndex = on ? 0 : -1;
      const p = panelFor(t);
      if (p) p.classList.toggle("active", on);
    });
    if (moveFocus) tab.focus();
  };

  tabs.forEach((tab, i) => {
    tab.addEventListener("click", () => select(tab, false));
    tab.addEventListener("keydown", (e) => {
      let next = null;
      if (e.key === "ArrowRight") next = tabs[(i + 1) % tabs.length];
      else if (e.key === "ArrowLeft") next = tabs[(i - 1 + tabs.length) % tabs.length];
      else if (e.key === "Home") next = tabs[0];
      else if (e.key === "End") next = tabs[tabs.length - 1];
      if (next) {
        e.preventDefault();
        select(next, true);
      }
    });
  });

  select(tabs.find((t) => t.classList.contains("active")) || tabs[0], false);
}

/* Moduli RSVP delegati a js/rsvp.js */

/* 7. Pulsante "Conferma" fisso su mobile: nascosto quando la sezione RSVP
      (o il pulsante "Conferma" della hero) è visibile. Non tocca l'invio del modulo. */
function initMobileCta() {
  const cta = document.getElementById("mobileCta");
  const rsvp = document.getElementById("rsvp");
  if (!cta || !rsvp || !("IntersectionObserver" in window)) return;

  const targets = [rsvp, document.querySelector(".hero-actions")].filter(Boolean);
  const visible = new Set();
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) visible.add(entry.target);
      else visible.delete(entry.target);
    });
    cta.classList.toggle("is-hidden", visible.size > 0);
  });

  targets.forEach((el) => observer.observe(el));
}

/* Accessibilità RSVP delegata a js/rsvp.js */

/* 9. Mappe Google caricate solo al tocco (evitano ~5 MB su mobile e i cookie di Google
      finché l'ospite non le apre). Separato dal modulo RSVP. */
function initLazyMaps() {
  document.querySelectorAll(".map-lazy").forEach((wrap) => {
    const btn = wrap.querySelector(".map-load");
    if (!btn) return;
    btn.addEventListener("click", () => {
      const iframe = document.createElement("iframe");
      iframe.title = wrap.dataset.mapTitle || "Mappa";
      iframe.referrerPolicy = "no-referrer-when-downgrade";
      iframe.setAttribute("allowfullscreen", "");
      iframe.src = wrap.dataset.mapSrc;
      wrap.replaceChildren(iframe);
      iframe.focus();
    });
  });
}

/* 10. Hub Informazioni Ospiti: FAQ Accordion, Link Normali e Deep-linking */
function initFaqAccordion() {
  const categories = document.querySelectorAll(".faq-category");
  if (!categories.length) return;

  categories.forEach((cat) => {
    const detailsList = cat.querySelectorAll("details.faq-item");
    detailsList.forEach((detail) => {
      detail.addEventListener("toggle", () => {
        if (detail.open) {
          detailsList.forEach((other) => {
            if (other !== detail && other.open) {
              other.open = false;
            }
          });
        }
      });
    });
  });
}

function initInfoLinks() {
  const infoContainer = document.getElementById("info");
  if (!infoContainer) return;

  const links = infoContainer.querySelectorAll("a[href]");
  links.forEach((link) => {
    const href = link.getAttribute("href") || "";
    let parsedUrl = null;
    try {
      parsedUrl = new URL(href, window.location.origin);
    } catch {
      return;
    }
    const isHttp = parsedUrl.protocol === "http:" || parsedUrl.protocol === "https:";
    const isExternal = isHttp && parsedUrl.origin !== window.location.origin;
    if (isExternal && !link.hasAttribute("target")) {
      link.setAttribute("target", "_blank");
      link.setAttribute("rel", "noopener noreferrer");
    }
    if (
      parsedUrl.protocol === "https:" &&
      parsedUrl.hostname === "maps.google.com" &&
      !link.hasAttribute("aria-label")
    ) {
      const text = link.textContent.trim();
      link.setAttribute("aria-label", `Apri indicazioni per ${text || "la location"} su Google Maps`);
    }
  });
}

function initDeepLinkHash() {
  if (!window.location.hash) return;
  let targetId = "";
  try {
    targetId = decodeURIComponent(window.location.hash.slice(1));
  } catch {
    return;
  }
  const targetEl = targetId ? document.getElementById(targetId) : null;
  if (!targetEl) return;

  if (targetEl.tagName === "DETAILS" && targetEl.classList.contains("faq-item")) {
    targetEl.open = true;
    const summary = targetEl.querySelector("summary");
    if (summary) summary.focus();
  } else if (targetEl.classList.contains("timeline-item") || targetEl.classList.contains("accommodation-card")) {
    targetEl.scrollIntoView({ behavior: "smooth", block: "center" });
  }
}
