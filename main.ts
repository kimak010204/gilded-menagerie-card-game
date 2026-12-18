// The Gilded Menagerie — entry program (Node 22, standard library only).
// Hands the game in: copies game/ and screenshots/ from beside this file to
// the output directory (/output in the grader, MAKEFUN_OUTPUT_DIR outside
// it) and writes dossier.json there with the vendored make.fun library, so
// the judge reads exactly the screenshots and source outline we ship.
import { cpSync, existsSync, mkdirSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier, type DossierCaps } from "./vendor/makefun-game.ts";

const repoDir = fileURLToPath(new URL(".", import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

// The scorer's caps: 160 KiB of source text in the dossier, at most 4
// screenshots of 256 KiB, and the game tree limits.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function copyIntoOutput(name: string): void {
  const from = join(repoDir, name);
  if (!existsSync(from)) throw new Error(`missing ${name}/ beside main.ts`);
  cpSync(from, join(outputDir, name), { recursive: true });
}

const shots = existsSync(join(repoDir, "screenshots"))
  ? readdirSync(join(repoDir, "screenshots")).filter((name) => !name.startsWith("."))
  : [];
if (shots.length < 3 || shots.length > 4)
  throw new Error(`screenshots/ must hold 3 or 4 images, found ${shots.length}: ${shots.join(", ")}`);

mkdirSync(outputDir, { recursive: true });
copyIntoOutput("game");
copyIntoOutput("screenshots");
writeFileSync(join(outputDir, "dossier.json"), buildDossier(outputDir, caps));
console.log("The Gilded Menagerie: game, screenshots and dossier.json written to", outputDir);
