"""RSVP reminder and deadline expiration job.

Processes RSVP records, marks expired records as 'scaduto',
and sends reminder emails to pending guests respecting a 7-day cooldown.
"""

from __future__ import annotations

from datetime import datetime, timedelta, timezone
import secrets
from typing import Any, Callable, Dict, List, Optional

REMINDER_COOLDOWN_DAYS = 7


def parse_iso_datetime(dt_str: Optional[str]) -> Optional[datetime]:
    """Parse ISO formatted datetime string into a timezone-aware UTC datetime."""
    if not dt_str:
        return None
    dt = datetime.fromisoformat(dt_str.replace("Z", "+00:00"))
    if dt.tzinfo is None:
        dt = dt.replace(tzinfo=timezone.utc)
    return dt.astimezone(timezone.utc)


def build_reminder_link(token: str, base_url: str = "https://example.com/rsvp") -> str:
    """Construct reminder link containing only the opaque token.

    Ensures no personal data (name, email, phone) is present in the URL.
    """
    clean_base = base_url.rstrip("/")
    return f"{clean_base}?token={token}"


def process_rsvp_reminders(
    records: List[Dict[str, Any]],
    deadline: datetime,
    now: Optional[datetime] = None,
    mail_sender: Optional[Callable[[str, str], bool]] = None,
    token_generator: Optional[Callable[[], str]] = None,
    base_url: str = "https://example.com/rsvp",
) -> Dict[str, Any]:
    """Process RSVP records for reminders and expiration.

    Acceptance criteria:
    1. Confirmed or declined guests do not receive reminders.
    2. At most one reminder every 7 days per guest (idempotent execution).
    3. Reminder link contains only an opaque token; no personal data.
    4. If past deadline, pending status is transitioned to 'scaduto'.
    """
    if now is None:
        now = datetime.now(timezone.utc)
    elif now.tzinfo is None:
        now = now.replace(tzinfo=timezone.utc)
    else:
        now = now.astimezone(timezone.utc)

    if deadline.tzinfo is None:
        deadline = deadline.replace(tzinfo=timezone.utc)
    else:
        deadline = deadline.astimezone(timezone.utc)

    if token_generator is None:
        token_generator = lambda: secrets.token_urlsafe(24)  # noqa: E731

    now_iso = now.isoformat()
    cooldown = timedelta(days=REMINDER_COOLDOWN_DAYS)

    reminders_sent = 0
    expired_count = 0
    skipped_count = 0

    is_past_deadline = now >= deadline

    for record in records:
        status = record.get("response_status")

        # Guests already confirmed, declined, or on waitlist should not be touched here
        if status in ("confirmed", "declined", "waiting"):
            skipped_count += 1
            continue

        # If status is already expired
        if status == "scaduto":
            skipped_count += 1
            continue

        # Status is pending
        if status == "pending":
            if is_past_deadline:
                record["response_status"] = "scaduto"
                record["updated_at"] = now_iso
                expired_count += 1
                continue

            # Check cooldown against last_sent_reminder
            last_sent_str = record.get("last_sent_reminder")
            last_sent_dt = parse_iso_datetime(last_sent_str)

            if last_sent_dt is not None and (now - last_sent_dt) < cooldown:
                # Within 7-day cooldown: skip
                skipped_count += 1
                continue

            # Generate or reuse opaque token
            token = record.get("opaque_token")
            if not token:
                token = token_generator()
                record["opaque_token"] = token

            reminder_url = build_reminder_link(token, base_url=base_url)

            # Send email reminder
            if mail_sender is not None:
                mail_sender(record.get("email", ""), reminder_url)

            record["last_sent_reminder"] = now_iso
            record["updated_at"] = now_iso
            reminders_sent += 1
        else:
            skipped_count += 1

    return {
        "reminders_sent": reminders_sent,
        "expired_count": expired_count,
        "skipped_count": skipped_count,
        "processed_total": len(records),
    }


def main() -> None:
    """CLI entrypoint for scheduled execution."""
    now = datetime.now(timezone.utc)
    # Default fallback deadline: +14 days if not configured
    deadline = now + timedelta(days=14)
    result = process_rsvp_reminders([], deadline=deadline, now=now)
    print(f"RSVP reminder job completed: {result}")


if __name__ == "__main__":
    main()
