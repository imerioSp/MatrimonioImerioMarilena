/**
 * Generatore ICS lato client (RFC 5545).
 * Nessuna rete: il file viene costruito interamente nel browser.
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) {
    module.exports = api;
  }
  root.WeddingIcs = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const TZID = "Europe/Rome";

  function encodeUtf8(str) {
    if (typeof TextEncoder !== "undefined") {
      return new TextEncoder().encode(str);
    }
    // Fallback Node < util
    return Uint8Array.from(Buffer.from(str, "utf8"));
  }

  function decodeUtf8(bytes) {
    if (typeof TextDecoder !== "undefined") {
      return new TextDecoder("utf-8").decode(bytes);
    }
    return Buffer.from(bytes).toString("utf8");
  }

  /**
   * Piegatura delle righe a 75 ottetti, con CRLF e spazio iniziale (RFC 5545 §3.1).
   * Non spezza un carattere UTF-8 a metà.
   */
  function foldLine(line) {
    const bytes = encodeUtf8(line);
    if (bytes.length <= 75) return line;

    const parts = [];
    let start = 0;
    let limit = 75;
    while (start < bytes.length) {
      let end = Math.min(start + limit, bytes.length);
      if (end < bytes.length) {
        while (end > start && (bytes[end] & 0xc0) === 0x80) {
          end -= 1;
        }
        if (end === start) {
          end = Math.min(start + limit, bytes.length);
        }
      }
      parts.push(decodeUtf8(bytes.subarray(start, end)));
      start = end;
      limit = 74;
    }
    return parts[0] + parts.slice(1).map((p) => "\r\n " + p).join("");
  }

  /** Escape di TEXT (RFC 5545 §3.3.11): backslash, punto e virgola, virgola, newline. */
  function escapeText(value) {
    return String(value ?? "")
      .replace(/\\/g, "\\\\")
      .replace(/\r\n/g, "\n")
      .replace(/\r/g, "\n")
      .replace(/\n/g, "\\n")
      .replace(/;/g, "\\;")
      .replace(/,/g, "\\,");
  }

  /** "2027-10-09T15:00:00" oppure Date -> 20271009T150000 */
  function formatLocal(isoLocal) {
    const m = String(isoLocal).match(
      /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?/
    );
    if (!m) {
      throw new Error("Data/ora non valida: " + isoLocal);
    }
    return `${m[1]}${m[2]}${m[3]}T${m[4]}${m[5]}${m[6] || "00"}`;
  }

  function formatUtc(date) {
    const d = date instanceof Date ? date : new Date(date);
    const y = d.getUTCFullYear();
    const mo = String(d.getUTCMonth() + 1).padStart(2, "0");
    const da = String(d.getUTCDate()).padStart(2, "0");
    const h = String(d.getUTCHours()).padStart(2, "0");
    const mi = String(d.getUTCMinutes()).padStart(2, "0");
    const s = String(d.getUTCSeconds()).padStart(2, "0");
    return `${y}${mo}${da}T${h}${mi}${s}Z`;
  }

  function vtimezone() {
    return [
      "BEGIN:VTIMEZONE",
      "TZID:Europe/Rome",
      "X-LIC-LOCATION:Europe/Rome",
      "BEGIN:DAYLIGHT",
      "TZOFFSETFROM:+0100",
      "TZOFFSETTO:+0200",
      "TZNAME:CEST",
      "DTSTART:19700329T020000",
      "RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=-1SU",
      "END:DAYLIGHT",
      "BEGIN:STANDARD",
      "TZOFFSETFROM:+0200",
      "TZOFFSETTO:+0100",
      "TZNAME:CET",
      "DTSTART:19701025T030000",
      "RRULE:FREQ=YEARLY;BYMONTH=10;BYDAY=-1SU",
      "END:STANDARD",
      "END:VTIMEZONE"
    ];
  }

  /**
   * reminders: array di { trigger: "-P7D" } o { weeks: 1 } / { days: 1 }
   */
  function triggerOf(reminder) {
    if (!reminder) return null;
    if (reminder.trigger) return reminder.trigger;
    if (reminder.weeks) return "-P" + reminder.weeks + "W";
    if (reminder.days) return "-P" + reminder.days + "D";
    if (reminder.hours) return "-PT" + reminder.hours + "H";
    return null;
  }

  function valarms(reminders, summary) {
    const lines = [];
    (reminders || []).forEach((reminder) => {
      const trigger = triggerOf(reminder);
      if (!trigger) return;
      lines.push(
        "BEGIN:VALARM",
        "ACTION:DISPLAY",
        "DESCRIPTION:" + escapeText("Promemoria: " + (summary || "Evento")),
        "TRIGGER:" + trigger,
        "END:VALARM"
      );
    });
    return lines;
  }

  function buildEvent(event, options) {
    const opts = options || {};
    const reminders = opts.reminders || [];
    const dtstamp = opts.dtstamp || formatUtc(new Date());
    const uid = event.uid || (event.id + "@imeriosp.github.io");
    const summary = event.title;
    const lines = [
      "BEGIN:VEVENT",
      "UID:" + uid,
      "DTSTAMP:" + dtstamp,
      "DTSTART;TZID=" + TZID + ":" + formatLocal(event.start)
    ];
    if (event.end) {
      lines.push("DTEND;TZID=" + TZID + ":" + formatLocal(event.end));
    }
    lines.push("SUMMARY:" + escapeText(summary));
    if (event.location) {
      lines.push("LOCATION:" + escapeText(event.location));
    }
    let description = event.description || "";
    if (event.endPlaceholder) {
      const note = "Orario di fine da confermare: " + event.endPlaceholder;
      description = description ? description + "\n\n" + note : note;
    }
    if (description) {
      lines.push("DESCRIPTION:" + escapeText(description));
    }
    lines.push("TRANSP:OPAQUE", "STATUS:CONFIRMED");
    lines.push.apply(lines, valarms(reminders, summary));
    lines.push("END:VEVENT");
    return lines;
  }

  /**
   * Costruisce un calendario con un solo evento (l'ospite può ripetere per l'altro).
   * Ritorna una stringa ICS con terminatori CRLF.
   */
  function buildCalendar(event, options) {
    if (!event || !event.start || !event.title) {
      throw new Error("Evento incompleto: servono title e start.");
    }
    const lines = [
      "BEGIN:VCALENDAR",
      "PRODID:-//Imerio e Marilena//Matrimonio 2027//IT",
      "VERSION:2.0",
      "CALSCALE:GREGORIAN",
      "METHOD:PUBLISH"
    ];
    lines.push.apply(lines, vtimezone());
    lines.push.apply(lines, buildEvent(event, options));
    lines.push("END:VCALENDAR");

    return lines.map(foldLine).join("\r\n") + "\r\n";
  }

  /**
   * URL template di Google Calendar. Aperto dall'ospite, nessuna chiamata API.
   * dates è in orario locale con ctz=Europe/Rome.
   */
  function googleTemplateUrl(event) {
    const start = formatLocal(event.start);
    const end = event.end ? formatLocal(event.end) : start;
    const params = new URLSearchParams({
      action: "TEMPLATE",
      text: event.title,
      dates: start + "/" + end,
      ctz: TZID,
      details: detailsForExternal(event),
      location: event.location || ""
    });
    return "https://calendar.google.com/calendar/render?" + params.toString();
  }

  /**
   * URL template di Outlook.com. Aperto dall'ospite, nessuna chiamata API.
   */
  function outlookTemplateUrl(event) {
    const params = new URLSearchParams({
      rru: "addevent",
      path: "/calendar/action/compose",
      subject: event.title,
      startdt: event.start,
      body: detailsForExternal(event),
      location: event.location || "",
      allday: "false"
    });
    if (event.end) {
      params.set("enddt", event.end);
    }
    return "https://outlook.live.com/calendar/0/deeplink/compose?" + params.toString();
  }

  function detailsForExternal(event) {
    let text = event.description || "";
    if (event.endPlaceholder) {
      const note = "Orario di fine da confermare: " + event.endPlaceholder;
      text = text ? text + "\n\n" + note : note;
    }
    text = text ? text + "\n\nFuso orario: Europe/Rome" : "Fuso orario: Europe/Rome";
    return text;
  }

  return {
    TZID,
    escapeText,
    foldLine,
    formatLocal,
    formatUtc,
    buildCalendar,
    googleTemplateUrl,
    outlookTemplateUrl
  };
});
