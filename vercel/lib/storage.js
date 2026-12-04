import { get, put, BlobPreconditionFailedError } from "@vercel/blob";
import { BLOB_JSON_PATH, BLOB_XLSX_PATH } from "./constants.js";
import { buildWorkbook } from "./workbook.js";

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

export async function appendSubmission(record) {
  let lastError;
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const { records, etag } = await loadSubmissions();
    records.push(record);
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

    try {
      await put(BLOB_JSON_PATH, json, jsonOptions);
      await put(BLOB_XLSX_PATH, xlsx, {
        access: "private",
        addRandomSuffix: false,
        allowOverwrite: true,
        contentType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        token: token()
      });
      return records;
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
