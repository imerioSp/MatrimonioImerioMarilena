import { get, put, BlobPreconditionFailedError } from "@vercel/blob";
import { BLOB_JSON_PATH, BLOB_XLSX_PATH } from "./constants.js";
import { buildWorkbook } from "./workbook.js";
import { ensureRecordIds, removeRecordById, withRecordId } from "./records.js";

function token() {
  return process.env.BLOB_READ_WRITE_TOKEN;
}

async function streamToBuffer(stream) {
  return Buffer.from(await new Response(stream).arrayBuffer());
}

export async function loadSubmissions() {
  const result = await get(BLOB_JSON_PATH, {
    access: "private",
    useCache: false,
    token: token()
  });
  if (!result || result.statusCode !== 200 || !result.stream) {
    return { records: [], etag: null };
  }
  const text = Buffer.from(await streamToBuffer(result.stream)).toString("utf8");
  const records = JSON.parse(text);
  if (!Array.isArray(records)) {
    throw new Error("Archivio RSVP non valido.");
  }
  return { records, etag: result.blob.etag };
}

async function saveRecords(records, etag) {
  const json = JSON.stringify(records, null, 2);
  const xlsx = await buildWorkbook(records);
  const jsonOptions = {
    access: "private",
    addRandomSuffix: false,
    contentType: "application/json; charset=utf-8",
    token: token()
  };
  if (etag) {
    jsonOptions.ifMatch = etag;
  }

  await put(BLOB_JSON_PATH, json, jsonOptions);
  await put(BLOB_XLSX_PATH, xlsx, {
    access: "private",
    addRandomSuffix: false,
    allowOverwrite: true,
    contentType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    token: token()
  });
}

async function mutateSubmissions(mutator) {
  let lastError;
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const { records, etag } = await loadSubmissions();
    const outcome = mutator(records);
    if (outcome.ok === false && outcome.reason !== "persist_ids") {
      return outcome;
    }
    if (!outcome.changed) {
      return outcome;
    }
    try {
      await saveRecords(outcome.records, etag);
      return outcome;
    } catch (err) {
      lastError = err;
      if (err instanceof BlobPreconditionFailedError && attempt < 2) {
        continue;
      }
      throw err;
    }
  }
  throw lastError;
}

export async function appendSubmission(record) {
  const result = await mutateSubmissions((records) => {
    const { records: withIds } = ensureRecordIds(records);
    withIds.push(withRecordId(record));
    return { ok: true, records: withIds, changed: true };
  });
  return result.records;
}

export async function listSubmissions({ persistIds = true } = {}) {
  const { records, etag } = await loadSubmissions();
  const { records: withIds, changed } = ensureRecordIds(records);
  if (changed && persistIds) {
    try {
      await saveRecords(withIds, etag);
    } catch (err) {
      if (!(err instanceof BlobPreconditionFailedError)) {
        throw err;
      }
      const retried = await mutateSubmissions((current) => {
        const ensured = ensureRecordIds(current);
        return { ok: true, records: ensured.records, changed: ensured.changed };
      });
      return retried.records;
    }
  }
  return withIds;
}

export async function deleteSubmission(id) {
  return mutateSubmissions((records) => {
    const removed = removeRecordById(records, id);
    if (!removed.ok && removed.changed) {
      return { ...removed, reason: "persist_ids" };
    }
    return removed;
  });
}

export async function loadWorkbookBuffer() {
  const result = await get(BLOB_XLSX_PATH, {
    access: "private",
    useCache: false,
    token: token()
  });
  if (!result || result.statusCode !== 200 || !result.stream) {
    return null;
  }
  return streamToBuffer(result.stream);
}
