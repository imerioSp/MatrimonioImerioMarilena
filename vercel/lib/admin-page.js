export function adminPageHtml() {
  return `<!DOCTYPE html>
<html lang="it">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <meta name="robots" content="noindex, nofollow" />
  <meta name="referrer" content="no-referrer" />
  <title>Conferme RSVP — area riservata</title>
  <style>
    :root {
      --bg: #faf7f2;
      --ink: #3c2f2a;
      --muted: #6b5a52;
      --line: rgba(90, 62, 48, 0.18);
      --card: #fffdf9;
      --accent: #8a4b3a;
      --accent-hover: #6f3b2e;
      --danger: #9b2c2c;
      --danger-bg: #fdecec;
      --ok: #2f6b4f;
      --focus: #1d4f91;
      --shadow: 0 10px 30px rgba(60, 47, 42, 0.08);
    }
    * { box-sizing: border-box; }
    html, body { margin: 0; padding: 0; }
    body {
      font-family: "Palatino Linotype", Palatino, "Book Antiqua", Georgia, serif;
      background: var(--bg);
      color: var(--ink);
      line-height: 1.5;
      min-height: 100vh;
    }
    .wrap { width: min(1120px, 94%); margin: 0 auto; padding: 2rem 0 3.5rem; }
    header h1 { font-size: clamp(1.6rem, 3vw, 2.1rem); margin: 0 0 0.35rem; font-weight: 600; }
    .lead { color: var(--muted); margin: 0 0 1.5rem; max-width: 42rem; }
    .card {
      background: var(--card);
      border: 1px solid var(--line);
      border-radius: 16px;
      box-shadow: var(--shadow);
      padding: 1.25rem 1.3rem;
    }
    label { display: block; font-weight: 600; margin-bottom: 0.35rem; }
    input[type="password"] {
      width: min(100%, 28rem);
      padding: 0.7rem 0.8rem;
      border: 1px solid var(--line);
      border-radius: 10px;
      font: inherit;
      background: #fff;
    }
    input:focus, button:focus-visible {
      outline: 3px solid color-mix(in srgb, var(--focus) 45%, white);
      outline-offset: 2px;
    }
    .row-actions, .toolbar, .login-actions {
      display: flex;
      flex-wrap: wrap;
      gap: 0.7rem;
      align-items: center;
      margin-top: 0.9rem;
    }
    button, .btn {
      font: inherit;
      border: 0;
      border-radius: 999px;
      padding: 0.55rem 1.05rem;
      cursor: pointer;
      background: var(--accent);
      color: #fff;
    }
    button:hover, .btn:hover { background: var(--accent-hover); }
    button:disabled { opacity: 0.6; cursor: not-allowed; }
    .btn-outline, button.btn-outline {
      background: transparent;
      color: var(--ink);
      border: 1px solid var(--line);
    }
    .btn-outline:hover { background: rgba(138, 75, 58, 0.08); }
    .btn-danger, button.btn-danger {
      background: var(--danger-bg);
      color: var(--danger);
      border: 1px solid color-mix(in srgb, var(--danger) 25%, white);
    }
    .btn-danger:hover { background: #f8d6d6; }
    .status { min-height: 1.4em; margin: 0.8rem 0 0; color: var(--muted); }
    .status.error { color: var(--danger); }
    .status.ok { color: var(--ok); }
    .hidden { display: none !important; }
    .table-wrap { overflow-x: auto; margin-top: 1rem; -webkit-overflow-scrolling: touch; }
    table { width: 100%; border-collapse: collapse; min-width: 64rem; }
    th, td {
      text-align: left;
      vertical-align: top;
      padding: 0.65rem 0.55rem;
      border-bottom: 1px solid var(--line);
      font-size: 0.95rem;
    }
    th { font-size: 0.82rem; letter-spacing: 0.02em; text-transform: uppercase; color: var(--muted); }
    td.notes { max-width: 16rem; }
    .count { color: var(--muted); margin: 0; }
    dialog {
      border: 1px solid var(--line);
      border-radius: 16px;
      padding: 1.3rem 1.4rem;
      max-width: 28rem;
      width: calc(100% - 2rem);
      background: var(--card);
      color: var(--ink);
    }
    dialog::backdrop { background: rgba(40, 28, 24, 0.45); }
    dialog h2 { margin: 0 0 0.5rem; font-size: 1.2rem; }
    dialog p { margin: 0 0 1rem; color: var(--muted); }
    .sr-only {
      position: absolute;
      width: 1px; height: 1px;
      padding: 0; margin: -1px;
      overflow: hidden; clip: rect(0, 0, 0, 0);
      white-space: nowrap; border: 0;
    }
  </style>
</head>
<body>
  <div class="wrap">
    <header>
      <h1>Conferme RSVP</h1>
      <p class="lead">Area riservata per consultare, scaricare ed eliminare le conferme del matrimonio. Il codice di accesso resta solo su questo dispositivo, per la durata della sessione.</p>
    </header>

    <section class="card" id="loginCard">
      <form id="loginForm" novalidate>
        <label for="accessCode">Codice di accesso</label>
        <input id="accessCode" name="accessCode" type="password" autocomplete="off" spellcheck="false" required />
        <div class="login-actions">
          <button type="submit">Accedi</button>
        </div>
      </form>
      <p class="status" id="loginStatus" role="status" aria-live="polite"></p>
    </section>

    <section class="card hidden" id="panel" hidden>
      <div class="toolbar">
        <p class="count" id="countLabel">Nessuna conferma caricata.</p>
        <button type="button" id="btnDownload" class="btn-outline">Scarica Excel</button>
        <button type="button" id="btnReload" class="btn-outline">Aggiorna elenco</button>
        <button type="button" id="btnLogout" class="btn-outline">Esci</button>
      </div>
      <p class="status" id="panelStatus" role="status" aria-live="polite"></p>
      <div class="table-wrap">
        <table>
          <caption class="sr-only">Elenco delle conferme RSVP</caption>
          <thead>
            <tr>
              <th scope="col">Data e ora</th>
              <th scope="col">Nome</th>
              <th scope="col">Presenza</th>
              <th scope="col">Adulti</th>
              <th scope="col">Bambini</th>
              <th scope="col">Età bambini</th>
              <th scope="col">Menu</th>
              <th scope="col">Allergie</th>
              <th scope="col">Hotel</th>
              <th scope="col">Note</th>
              <th scope="col">Azioni</th>
            </tr>
          </thead>
          <tbody id="rows"></tbody>
        </table>
      </div>
    </section>
  </div>

  <dialog id="confirmDialog" aria-labelledby="confirmTitle" aria-describedby="confirmText">
    <h2 id="confirmTitle">Eliminare questa conferma?</h2>
    <p id="confirmText">L'operazione non si può annullare. La conferma sarà tolta dall'elenco e dal file Excel.</p>
    <div class="row-actions">
      <button type="button" class="btn-danger" id="confirmDelete">Elimina</button>
      <button type="button" class="btn-outline" id="confirmCancel">Annulla</button>
    </div>
  </dialog>

  <script>
    (function () {
      const STORAGE_KEY = "rsvp_admin_token";
      const loginCard = document.getElementById("loginCard");
      const loginForm = document.getElementById("loginForm");
      const accessCode = document.getElementById("accessCode");
      const loginStatus = document.getElementById("loginStatus");
      const panel = document.getElementById("panel");
      const panelStatus = document.getElementById("panelStatus");
      const rows = document.getElementById("rows");
      const countLabel = document.getElementById("countLabel");
      const dialog = document.getElementById("confirmDialog");
      const confirmText = document.getElementById("confirmText");
      let pendingDeleteId = "";
      let pendingDeleteName = "";

      function token() {
        try { return sessionStorage.getItem(STORAGE_KEY) || ""; }
        catch { return ""; }
      }

      function saveToken(value) {
        try { sessionStorage.setItem(STORAGE_KEY, value); }
        catch { /* sessione non disponibile */ }
      }

      function clearToken() {
        try { sessionStorage.removeItem(STORAGE_KEY); }
        catch { /* ignore */ }
      }

      function setStatus(el, message, kind) {
        el.textContent = message || "";
        el.classList.remove("error", "ok");
        if (kind) el.classList.add(kind);
      }

      function formatDate(value) {
        if (!value) return "";
        const date = new Date(value);
        if (Number.isNaN(date.getTime())) return String(value);
        return date.toLocaleString("it-IT", { timeZone: "Europe/Rome" });
      }

      function textCell(value) {
        const td = document.createElement("td");
        td.textContent = value || "—";
        return td;
      }

      async function api(url, options) {
        const code = token();
        const res = await fetch(url, Object.assign({ cache: "no-store" }, options, {
          headers: Object.assign({
            Accept: "application/json",
            Authorization: "Bearer " + code
          }, (options && options.headers) || {})
        }));
        return res;
      }

      function showPanel(on) {
        loginCard.classList.toggle("hidden", on);
        loginCard.hidden = on;
        panel.classList.toggle("hidden", !on);
        panel.hidden = !on;
      }

      function render(records) {
        rows.replaceChildren();
        const list = Array.isArray(records) ? records : [];
        const n = list.length;
        countLabel.textContent = n === 0
          ? "Nessuna conferma al momento."
          : (n === 1 ? "1 conferma." : n + " conferme.");
        if (!n) return;
        for (const record of list) {
          const tr = document.createElement("tr");
          tr.append(
            textCell(formatDate(record.receivedAt)),
            textCell(record.guestName),
            textCell(record.attendance),
            textCell(record.adults),
            textCell(record.children),
            textCell(record.childrenAges),
            textCell(record.dietary),
            textCell(record.allergies),
            textCell(record.hotel)
          );
          const notes = textCell(record.notes);
          notes.className = "notes";
          tr.append(notes);
          const actions = document.createElement("td");
          const del = document.createElement("button");
          del.type = "button";
          del.className = "btn-danger";
          del.textContent = "Elimina";
          del.setAttribute("aria-label", "Elimina la conferma di " + (record.guestName || "questo ospite"));
          del.addEventListener("click", function () {
            pendingDeleteId = record.id || "";
            pendingDeleteName = record.guestName || "questa conferma";
            confirmText.textContent = "Stai per eliminare la conferma di «" + pendingDeleteName + "». L'operazione non si può annullare.";
            if (typeof dialog.showModal === "function") dialog.showModal();
            else if (window.confirm("Eliminare la conferma di " + pendingDeleteName + "?")) {
              removePending();
            }
          });
          actions.append(del);
          tr.append(actions);
          rows.append(tr);
        }
      }

      async function loadList() {
        setStatus(panelStatus, "Caricamento in corso...", null);
        const res = await api("/api/rsvp-admin");
        let data = {};
        try { data = await res.json(); } catch { data = {}; }
        if (res.status === 401) {
          clearToken();
          showPanel(false);
          setStatus(loginStatus, "Codice non valido o scaduto. Inseritelo di nuovo.", "error");
          accessCode.focus();
          return false;
        }
        if (!res.ok) {
          setStatus(panelStatus, data.error || "Non è stato possibile caricare le conferme.", "error");
          return false;
        }
        render(data.records || []);
        setStatus(panelStatus, "", null);
        return true;
      }

      async function removePending() {
        if (!pendingDeleteId) return;
        setStatus(panelStatus, "Eliminazione in corso...", null);
        const res = await api("/api/rsvp-admin?id=" + encodeURIComponent(pendingDeleteId), { method: "DELETE" });
        let data = {};
        try { data = await res.json(); } catch { data = {}; }
        pendingDeleteId = "";
        if (!res.ok) {
          setStatus(panelStatus, data.error || "Eliminazione non riuscita.", "error");
          return;
        }
        render(data.records || []);
        setStatus(panelStatus, "Conferma eliminata.", "ok");
      }

      loginForm.addEventListener("submit", async function (event) {
        event.preventDefault();
        const value = (accessCode.value || "").trim();
        if (!value) {
          setStatus(loginStatus, "Inserite il codice di accesso.", "error");
          accessCode.focus();
          return;
        }
        saveToken(value);
        accessCode.value = "";
        setStatus(loginStatus, "Verifica in corso...", null);
        const ok = await loadList();
        if (ok) {
          showPanel(true);
          setStatus(loginStatus, "", null);
        }
      });

      document.getElementById("btnReload").addEventListener("click", function () {
        loadList();
      });

      document.getElementById("btnLogout").addEventListener("click", function () {
        clearToken();
        render([]);
        showPanel(false);
        setStatus(loginStatus, "Sessione chiusa.", "ok");
        accessCode.focus();
      });

      document.getElementById("btnDownload").addEventListener("click", async function () {
        setStatus(panelStatus, "Preparazione del file Excel...", null);
        try {
          const res = await fetch("/api/rsvp-export", {
            cache: "no-store",
            headers: { Authorization: "Bearer " + token() }
          });
          if (res.status === 401) {
            clearToken();
            showPanel(false);
            setStatus(loginStatus, "Codice non valido. Inseritelo di nuovo.", "error");
            return;
          }
          if (res.status === 404) {
            setStatus(panelStatus, "Nessun file Excel disponibile al momento.", "error");
            return;
          }
          if (!res.ok) {
            setStatus(panelStatus, "Non è stato possibile scaricare il file.", "error");
            return;
          }
          const blob = await res.blob();
          const url = URL.createObjectURL(blob);
          const a = document.createElement("a");
          a.href = url;
          a.download = "rsvp-matrimonio.xlsx";
          document.body.append(a);
          a.click();
          a.remove();
          URL.revokeObjectURL(url);
          setStatus(panelStatus, "Download avviato.", "ok");
        } catch {
          setStatus(panelStatus, "Non è stato possibile scaricare il file.", "error");
        }
      });

      document.getElementById("confirmCancel").addEventListener("click", function () {
        pendingDeleteId = "";
        if (dialog.open) dialog.close();
      });
      document.getElementById("confirmDelete").addEventListener("click", function () {
        if (dialog.open) dialog.close();
        removePending();
      });

      if (token()) {
        showPanel(true);
        loadList();
      }
    })();
  </script>
</body>
</html>`;
}
