// main.ts — package TIDEBINDER for make.fun: copy game/ + screenshots/ to the output
// directory and write dossier.json with the vendored make.fun library. Node 22 stdlib only.
import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { buildDossier } from './vendor/makefun-game.ts';

const here = import.meta.dirname;
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

function copyTreeIntoOutput(name: string): void {
  const source = join(here, name);
  if (!existsSync(source)) throw new Error(`Missing ${name}/ next to main.ts — cannot package the game.`);
  cpSync(source, join(outputDir, name), { recursive: true });
}

function packageGame(): void {
  mkdirSync(outputDir, { recursive: true });
  copyTreeIntoOutput('game');
  copyTreeIntoOutput('screenshots');
  const dossier = buildDossier(outputDir, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
    game_path_max_bytes: 1000,
  });
  writeFileSync(join(outputDir, 'dossier.json'), dossier);
  console.log(`TIDEBINDER packaged to ${outputDir} (game/, screenshots/, dossier.json).`);
}

try {
  packageGame();
} catch (error) {
  console.error(`Packaging failed: ${error instanceof Error ? error.message : String(error)}`);
  process.exitCode = 1;
}
