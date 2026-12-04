#!/usr/bin/env python3
"""Valida i file ICS generati dal modulo JS usando il pacchetto icalendar."""
from __future__ import annotations

import sys
from pathlib import Path

try:
    from icalendar import Calendar
except ImportError:
    sys.stderr.write(
        "Manca il pacchetto Python 'icalendar'. Installalo con:\n"
        "  python3 -m pip install icalendar\n"
    )
    sys.exit(2)


def main() -> int:
    out_dir = Path(sys.argv[1] if len(sys.argv) > 1 else Path(__file__).parent / "output")
    files = sorted(out_dir.glob("*.ics"))
    if len(files) != 1:
        print(f"Atteso 1 file ICS in {out_dir}, trovati {len(files)}", file=sys.stderr)
        return 1

    errors: list[str] = []
    for path in files:
        raw = path.read_bytes()
        if b"\r\n" not in raw:
            errors.append(f"{path.name}: mancano i CRLF")
        try:
            cal = Calendar.from_ical(raw)
        except Exception as exc:  # noqa: BLE001
            errors.append(f"{path.name}: icalendar non è riuscito a leggerlo: {exc}")
            continue

        timezones = list(cal.walk("VTIMEZONE"))
        events = list(cal.walk("VEVENT"))
        if not timezones:
            errors.append(f"{path.name}: manca VTIMEZONE")
        else:
            tzid = str(timezones[0].get("TZID", ""))
            if tzid != "Europe/Rome":
                errors.append(f"{path.name}: TZID inatteso {tzid!r}")
        if len(events) != 1:
            errors.append(f"{path.name}: atteso 1 VEVENT, trovati {len(events)}")
            continue
        event = events[0]
        for prop in ("UID", "DTSTAMP", "DTSTART", "SUMMARY", "LOCATION"):
            if not event.get(prop):
                errors.append(f"{path.name}: manca {prop}")
        dtstart = event.get("DTSTART")
        if dtstart is not None and getattr(dtstart, "params", {}).get("TZID") != "Europe/Rome":
            errors.append(f"{path.name}: DTSTART senza TZID=Europe/Rome")
        dtend = event.get("DTEND")
        if not dtend:
            errors.append(f"{path.name}: manca DTEND")
        elif getattr(dtend, "params", {}).get("TZID") != "Europe/Rome":
            errors.append(f"{path.name}: DTEND senza TZID=Europe/Rome")
        alarms = list(event.walk("VALARM"))
        triggers = set()
        for alarm in alarms:
            trigger = alarm.get("TRIGGER")
            if trigger is None:
                continue
            raw = trigger.to_ical().decode("utf-8") if hasattr(trigger, "to_ical") else str(trigger)
            triggers.add(raw)
        if "-P7D" not in triggers or "-P1D" not in triggers:
            errors.append(f"{path.name}: VALARM attesi -P7D e -P1D, trovati {triggers}")

    if errors:
        print("Validazione icalendar fallita:", file=sys.stderr)
        for item in errors:
            print("- " + item, file=sys.stderr)
        return 1

    print(f"OK icalendar: {len(files)} file importabili ({', '.join(p.name for p in files)}).")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
