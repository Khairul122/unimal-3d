import { createHash } from "node:crypto";
import { readdirSync, readFileSync, writeFileSync } from "node:fs";

// Dijalankan setelah `next build`. Header CSP di vercel.json terpaksa mengizinkan semua skrip inline, karena halaman statis
// tidak bisa memakai nonce. <meta> ini mempersempitnya: hanya skrip inline yang dibuat Next saat build yang boleh berjalan,
// jadi skrip yang disisipkan orang lain ditolak browser. Kedua aturan berlaku bersamaan.

const pages = readdirSync("out", { recursive: true, encoding: "utf8" }).filter((f) => f.endsWith(".html")).map((f) => `out/${f}`);
if (!pages.length) throw new Error("out/ kosong: jalankan next build dulu");

for (const page of pages) {
  const html = readFileSync(page, "utf8");
  if (html.includes("http-equiv")) throw new Error(`${page} sudah punya CSP`);
  const inline = [...html.matchAll(/<script(?![^>]*\ssrc=)[^>]*>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
  const hashes = new Set(inline.map((s) => `'sha256-${createHash("sha256").update(s).digest("base64")}'`));
  const meta = `<meta http-equiv="Content-Security-Policy" content="script-src 'self' 'wasm-unsafe-eval' ${[...hashes].join(" ")}"/>`;
  const out = html.replace("<head>", () => `<head>${meta}`);
  if (out === html) throw new Error(`${page} tidak punya <head>`);
  writeFileSync(page, out);
}
console.log(`CSP: skrip inline dikunci di ${pages.length} halaman`);
