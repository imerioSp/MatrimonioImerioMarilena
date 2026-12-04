#!/usr/bin/env python3
"""Controlli strutturali sulla pagina: ID unici e assenza del markup RSVP spezzato."""
from __future__ import annotations

import re
import sys
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
HTML = (ROOT / "index.html").read_text(encoding="utf-8")


def main() -> int:
    errors: list[str] = []

    ids = re.findall(r'(?:^|[\s<])id="([^"]+)"', HTML)
    dups = {key: count for key, count in Counter(ids).items() if count > 1}
    if dups:
        errors.append("ID duplicati: " + ", ".join(f"{k}×{v}" for k, v in dups.items()))

    for token in ("</section> (nessuna", "</script></option>", 'id="rsvpForm"'):
        pass
    if "</section> (nessuna" in HTML or "</script></option>" in HTML:
        errors.append("Nel markup RSVP è rimasto del testo spezzato dal vecchio merge")

    if HTML.count('id="rsvpForm"') != 1:
        errors.append("Atteso un solo #rsvpForm")
    if HTML.count('id="formStatus"') != 1:
        errors.append("Atteso un solo #formStatus")
    if 'id="calendario"' not in HTML:
        errors.append("Manca la sezione #calendario")
    if "calendar-reminders" in HTML or "calendar-card" in HTML:
        errors.append("Nella sezione calendario sono rimaste schede o promemoria")
    if 'data-calendar-action="outlook"' in HTML or "Scarica ICS" in HTML:
        errors.append("Nella sezione calendario sono rimasti i pulsanti Outlook o Scarica ICS")
    if "[ORARIO DI FINE RICEVIMENTO]" in HTML:
        errors.append("È rimasto il segnaposto [ORARIO DI FINE RICEVIMENTO]")
    if HTML.count("<form") != HTML.count("</form>"):
        errors.append("Tag <form> non bilanciati")
    if HTML.count("<section") != HTML.count("</section>"):
        errors.append("Tag <section> non bilanciati")
    inline = re.findall(r"<script(?![^>]*\bsrc=)[^>]*>", HTML)
    if inline:
        errors.append("Script inline non attesi: " + ", ".join(inline))

    required_scripts = [
        "./js/ics.js",
        "./js/events-config.js",
        "./js/calendar.js",
        "./js/rsvp.js",
        "./js/main.js",
    ]
    for src in required_scripts:
        if src not in HTML:
            errors.append(f"Manca lo script {src}")

    if errors:
        print("Validazione HTML fallita:", file=sys.stderr)
        for item in errors:
            print("- " + item, file=sys.stderr)
        return 1

    print("OK HTML: ID unici, sezione calendario presente, modulo RSVP singolo.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
