/** Baixa apenas os dois scripts públicos para o teste isolado. Nenhum deles roda no Node. */
import { mkdir, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { loadEnv } from "vite";

const id = loadEnv("production", process.cwd()).VITE_CLARITY_ID;
if (!/^[a-z0-9]+$/i.test(id ?? "")) throw new Error("Missing or invalid Clarity project ID");
const version = "0.8.78";
const sdkUrl = "https://scripts.clarity.ms/" + version + "/clarity.js";

async function download(url) {
  const response = await fetch(url, { redirect: "error", signal: AbortSignal.timeout(15000) });
  if (!response.ok) throw new Error("Clarity download failed: " + response.status);
  return response.text();
}

const tag = await download("https://www.clarity.ms/tag/" + id);
if (
  !tag.includes('"projectId":"' + id + '"') ||
  !tag.includes('"track":false') ||
  !tag.includes(sdkUrl)
) {
  throw new Error("Unexpected Clarity project, cookie settings or SDK version");
}
const sdk = await download(sdkUrl);
if (
  createHash("sha256").update(sdk).digest("hex") !==
  "485ac38df16d60e1a055fc05662d6eea1e91b52c49adeffb03fc8e886da645e5"
) {
  throw new Error("Unexpected Clarity SDK digest");
}
const cache = "node_modules/.cache/clarity";
await mkdir(cache, { recursive: true });
await writeFile(cache + "/tag.js", tag);
await writeFile(cache + "/clarity.js", sdk);
console.log("Clarity SDK cached", version, "track=false");
