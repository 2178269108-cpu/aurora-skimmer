// Aurora Skimmer — entry hand-in (Node.js 22.18+, TypeScript runs as-is).
// Copies game/ and screenshots/ beside this file to /output (or
// $MAKEFUN_OUTPUT_DIR outside the grader) and writes /output/dossier.json
// with buildDossier from the vendored make.fun library, under the scorer's
// caps. The game itself is one offline static file: game/index.html.
import { cpSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier, DossierError, type DossierCaps } from "./vendor/makefun-game.ts";

const here = fileURLToPath(new URL(".", import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

// Offline guard: the game must make no network request.
const html = readFileSync(join(here, "game", "index.html"), "utf8");
if (/(?:src|href)\s*=\s*["']https?:\/\//i.test(html) || /\bfetch\s*\(|XMLHttpRequest|WebSocket/.test(html)) {
  console.error("[aurora-skimmer] ERROR: game/index.html references the network; it must play offline");
  process.exit(1);
}

mkdirSync(out, { recursive: true });
cpSync(join(here, "game"), join(out, "game"), { recursive: true });
mkdirSync(join(out, "screenshots"), { recursive: true });
if (existsSync(join(here, "screenshots"))) {
  cpSync(join(here, "screenshots"), join(out, "screenshots"), { recursive: true });
}

// The scorer's caps: text_max_bytes shapes the dossier text; the rest refuse
// an entry the scorer would refuse (over 4 screenshots or one over 256 KiB,
// over 993 entries or 48 MiB under game/, a game path over 1000 bytes).
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};
try {
  writeFileSync(join(out, "dossier.json"), buildDossier(out, caps));
  console.log(`[aurora-skimmer] handed in: game/ + screenshots/ + dossier.json -> ${out}`);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(`[aurora-skimmer] no dossier.json written: ${err.message}`);
  process.exitCode = 1;
}
