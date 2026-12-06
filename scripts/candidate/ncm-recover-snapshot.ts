/** BL-015: recover NCM snapshot with SHA-256. Does not load DB or approve license. */
import { createHash } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";

const SOURCE_URL = "https://portalunico.siscomex.gov.br/classif/api/publico/nomenclatura/download/json";
const MAX_BYTES = 100 * 1024 * 1024;

export async function recoverNcmSnapshot(authorizedDirectory: string) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 60_000);
  try {
    const response = await fetch(SOURCE_URL, { signal: controller.signal, redirect: "error" });
    if (!response.ok || !response.body) throw new Error(`HTTP ${response.status}`);
    const reader = response.body.getReader();
    const chunks: Uint8Array[] = [];
    let total = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > MAX_BYTES) { await reader.cancel(); throw new Error("size limit"); }
      chunks.push(value);
    }
    const bytes = Buffer.concat(chunks);
    const sha256 = createHash("sha256").update(bytes).digest("hex");
    const document = JSON.parse(bytes.toString("utf8"));
    if (!Array.isArray(document.Nomenclaturas) || document.Nomenclaturas.length === 0) {
      throw new Error("unexpected schema");
    }
    await mkdir(authorizedDirectory, { recursive: true, mode: 0o700 });
    const filename = `ncm-${sha256}.json`;
    await writeFile(join(authorizedDirectory, filename), bytes, { flag: "wx", mode: 0o600 });
    return { sourceId: "ncm", sha256, byteSize: total, recordCount: document.Nomenclaturas.length, status: "RECOVERED_PENDING_REVIEW" };
  } finally {
    clearTimeout(timeout);
  }
}
