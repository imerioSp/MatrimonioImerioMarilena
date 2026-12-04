import { randomUUID } from "node:crypto";

export function hasStableId(record) {
  return Boolean(record && typeof record.id === "string" && record.id.trim());
}

export function withRecordId(record) {
  if (hasStableId(record)) {
    return record.id === record.id.trim() ? record : { ...record, id: record.id.trim() };
  }
  return { id: randomUUID(), ...record };
}

/**
 * Assegna un id stabile alle conferme che non ne hanno uno (archivi precedenti).
 * Gli id già presenti restano invariati.
 */
export function ensureRecordIds(records) {
  if (!Array.isArray(records)) {
    throw new Error("Archivio RSVP non valido.");
  }
  let changed = false;
  const next = records.map((record) => {
    if (hasStableId(record)) {
      const trimmed = record.id.trim();
      if (trimmed === record.id) return record;
      changed = true;
      return { ...record, id: trimmed };
    }
    changed = true;
    return withRecordId(record);
  });
  return { records: next, changed };
}

/**
 * Rimuove la conferma con l'id indicato. Restituisce notFound se l'id non c'è.
 */
export function removeRecordById(records, id) {
  const wanted = typeof id === "string" ? id.trim() : "";
  if (!wanted) {
    return { ok: false, reason: "invalid", records };
  }
  const { records: withIds, changed } = ensureRecordIds(records);
  const next = withIds.filter((record) => record.id !== wanted);
  if (next.length === withIds.length) {
    return { ok: false, reason: "not_found", records: withIds, changed };
  }
  return { ok: true, records: next, changed: true };
}
