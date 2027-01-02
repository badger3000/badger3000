// Moves raw pen exports (exports/accounts/_raw/<scale>/<node>.png) to their
// named files from exports/accounts/manifest.json and checks each PNG's size.
import { readFileSync, mkdirSync, renameSync, existsSync, rmSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "exports", "accounts");
const { assets } = JSON.parse(readFileSync(join(root, "manifest.json"), "utf8"));
let failed = false;

for (const a of assets) {
  const raw = join(root, "_raw", String(a.scale), `${a.node}.png`);
  const out = join(root, a.file);
  if (!existsSync(raw)) { console.warn(`skip  ${a.file} (no ${raw})`); continue; }
  mkdirSync(dirname(out), { recursive: true });
  renameSync(raw, out);
  const png = readFileSync(out);
  const w = png.readUInt32BE(16), h = png.readUInt32BE(20);
  const ok = Math.abs(w - a.width) <= 1 && Math.abs(h - a.height) <= 1;
  if (!ok) failed = true;
  console.log(`${ok ? "ok   " : "SIZE "} ${a.file} ${w}×${h}${ok ? "" : ` (want ${a.width}×${a.height})`}`);
}
rmSync(join(root, "_raw"), { recursive: true, force: true });
process.exit(failed ? 1 : 0);
