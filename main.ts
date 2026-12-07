// Nasi Goreng Jam 2 Pagi — the hand-in program for the make.fun point-and-click bounty
// (Node 22, standard library only). The game is this directory's game/ folder: plain static
// files a desktop browser loads offline, no build step and no network request. Rian, a hungry
// kos kid at 2 a.m., hunts down leftover rice, an egg and kecap, fries them on the stove and
// eats until the win screen. This program copies game/ and screenshots/ from beside this file
// to /output and writes /output/dossier.json with the vendored make.fun library — and then it
// checks its own work: it refuses early, in plain words, when game/ or screenshots/ is not
// where it should be; it compares every copied file against its source by size and sha256 and
// fails loudly on any mismatch; and it leaves a manifest.json beside dossier.json listing
// every handed-in file with its size and hash. dossier.json itself is left exactly as
// buildDossier writes it: the gate rebuilds it and compares byte for byte, so nothing extra
// goes in there. The manifest carries no timestamp, so two runs of this program write the
// same bytes.
//
// Serve it locally with `node serve.ts`, then open http://localhost:8080.
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { createHash } from 'node:crypto';
import { cpSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { closeSync, lstatSync, openSync, readdirSync, readSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';
import { DOSSIER_MAX_BYTES, DOSSIER_MAX_IMAGES, DossierError, GAME_PATH_MAX_BYTES, INDEX_HTML_MAX_BYTES, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// ---- this hand-in's own checks: pre-flight, copy verification, manifest ----

/** Stop the run with a plain-words error on stderr and a non-zero exit. */
function fail(message: string): never {
  console.error(`main.ts: ${message}`);
  process.exit(1);
}

/** One plain file inside a handed-in tree, with the size and sha256 its copy must match. */
interface HandedFile {
  path: string;
  bytes: number;
  sha256: string;
}

/** The sha256 hex of a file's whole bytes. */
function sha256Of(path: string): string {
  return createHash('sha256').update(readFileSync(path)).digest('hex');
}

/**
 * Every plain file under `root`, as paths relative to it, in name order. A directory is
 * walked; anything that is neither a plain file nor a directory (a symlink, a socket) stops
 * the run, because the gate only accepts plain files and directories.
 */
function listFiles(root: string, rel = ''): string[] {
  const found: string[] = [];
  for (const entry of readdirSync(rel === '' ? root : join(root, rel), { withFileTypes: true })) {
    const path = rel === '' ? entry.name : `${rel}/${entry.name}`;
    if (entry.isDirectory()) found.push(...listFiles(root, path));
    else if (entry.isFile()) found.push(path);
    else fail(`${root}/${path} is not a plain file or directory (the entry holds plain files and directories only)`);
  }
  return found.sort();
}

// Pre-flight: refuse early, in plain words, instead of failing halfway through the copy
// with a raw error from the file system.
const gameDir = join(here, 'game');
const shotsDir = join(here, 'screenshots');
if (!existsSync(gameDir) || !lstatSync(gameDir).isDirectory()) {
  fail('game/ is missing or not a directory (it holds the playable game, with index.html at its root)');
}
const indexHtml = join(gameDir, 'index.html');
if (!existsSync(indexHtml) || !lstatSync(indexHtml).isFile()) {
  fail('game/index.html is missing or not a regular file (the page a browser opens)');
}
if (!existsSync(shotsDir) || !lstatSync(shotsDir).isDirectory()) {
  fail('screenshots/ is missing or not a directory (it holds 3 or 4 PNG or JPEG renders of the game)');
}

// Copy, then prove the copy: every file the source holds must be in /output with the same
// size and the same bytes, and nothing extra may sit beside them — a stale file from an
// earlier run in the same output directory is a mismatch, not something to keep quiet.
// An output path that already exists as a plain file (not a directory) is refused here,
// in plain words, instead of failing inside the copy with a raw file-system error.
if (existsSync(out) && !lstatSync(out).isDirectory()) {
  fail(`${out} exists and is not a directory (MAKEFUN_OUTPUT_DIR must name a directory)`);
}
mkdirSync(out, { recursive: true });
cpSync(gameDir, join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
cpSync(shotsDir, join(out, 'screenshots'), { recursive: true });

function verifyCopy(sourceDir: string, destDir: string, label: string): HandedFile[] {
  const sourceFiles = listFiles(sourceDir);
  const destFiles = listFiles(destDir);
  const missing = sourceFiles.filter((f) => !destFiles.includes(f));
  if (missing.length > 0) {
    fail(`${label}/ did not copy whole: missing ${missing.slice(0, 5).join(', ')}${missing.length > 5 ? ` and ${missing.length - 5} more` : ''}`);
  }
  const extra = destFiles.filter((f) => !sourceFiles.includes(f));
  if (extra.length > 0) {
    fail(`${label}/ in ${out} holds files the entry does not: ${extra.slice(0, 5).join(', ')}${extra.length > 5 ? ` and ${extra.length - 5} more` : ''}`);
  }
  const copied: HandedFile[] = [];
  for (const path of sourceFiles) {
    const sourcePath = join(sourceDir, path);
    const destPath = join(destDir, path);
    const sourceBytes = lstatSync(sourcePath).size;
    const destBytes = lstatSync(destPath).size;
    if (sourceBytes !== destBytes) {
      fail(`${label}/${path} copied as ${destBytes} bytes, but the source is ${sourceBytes} bytes`);
    }
    const sourceHash = sha256Of(sourcePath);
    if (sourceHash !== sha256Of(destPath)) {
      fail(`${label}/${path} copied with different bytes than the source (sha256 mismatch)`);
    }
    copied.push({ path: `${label}/${path}`, bytes: sourceBytes, sha256: sourceHash });
  }
  return copied;
}

const handedFiles = [
  ...verifyCopy(gameDir, join(out, 'game'), 'game'),
  ...verifyCopy(shotsDir, join(out, 'screenshots'), 'screenshots'),
];

// The scorer's own caps (reference/gate.json): only text_max_bytes shapes the bytes; the others refuse an entry the
// scorer would refuse (more than 4 screenshots or one over 256 KiB; more than 993 files in game/ or 48 MiB of game
// files, in all, or a path under game/ over 1000 bytes: game/ counts beside /output's own 1000-entry cap, its
// screenshots/ and dossier.json).
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};
try {
  writeFileSync(
    join(out, 'dossier.json'),
    buildDossier(out, caps),
  );
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  // buildDossier stops at its first refusal; print every one, each path with the cap it is over, and exit 1. The
  // grader keeps a run's output from you, so a local run (above) is where you read this before you submit.
  console.error(refusalReport(out, 'game', caps, err));
  process.exitCode = 1;
}

// The manifest: every handed-in file with its size and sha256, as plain JSON beside
// dossier.json. It holds no timestamp and nothing else that changes between runs, so two
// runs of this program write the same bytes. dossier.json itself is not listed by the copy
// check above, so it joins the manifest here, after buildDossier wrote it.
const dossierPath = join(out, 'dossier.json');
if (!existsSync(dossierPath) || !lstatSync(dossierPath).isFile() || lstatSync(dossierPath).size === 0) {
  fail('dossier.json was not written');
}
const manifestFiles = [
  ...handedFiles,
  { path: 'dossier.json', bytes: lstatSync(dossierPath).size, sha256: sha256Of(dossierPath) },
];
const manifest = {
  format: 'nasi-goreng-manifest/v1',
  game: 'Nasi Goreng Jam 2 Pagi',
  files: manifestFiles,
  total_files: manifestFiles.length,
  total_bytes: manifestFiles.reduce((sum, f) => sum + f.bytes, 0),
};
writeFileSync(join(out, 'manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`);

console.log(
  `main.ts: handed in ${manifest.total_files} files (${manifest.total_bytes.toLocaleString('en-US')} bytes) to ${out}`,
);

// ---- dossier refusals: this block is the same in every make.fun game and app kit's main.ts ----

/**
 * Every refusal buildDossier would make of `dir` under `caps`, one line each, where buildDossier itself stops at the
 * first: a cap (`dossier cap:`) with the path over it and what was measured, a count or bytes, or another rule a file
 * breaks (`dossier:`). `root` is the directory the kit hands in, game or app. It reads only directory listings and
 * each screenshot's first 8 bytes.
 */
function dossierRefusals(dir: string, root: 'game' | 'app', caps: DossierCaps): string[] {
  const found: string[] = [];
  const n = (v: number): string => v.toLocaleString('en-US');
  const cap = (k: 'max_files' | 'max_bytes' | 'path_max_bytes'): number | undefined => (caps as unknown as Record<string, number | undefined>)[`${root}_${k}`];
  const isDirectory = (path: string): boolean => {
    try {
      return lstatSync(path).isDirectory();
    } catch {
      return false;
    }
  };
  const listing = (path: string, shown: string) => {
    try {
      return readdirSync(path, { withFileTypes: true });
    } catch {
      found.push(`dossier: ${shown} cannot be read`);
      return [];
    }
  };

  // The tree, walked as buildDossier walks it: every file, directory and link is an entry, and the files' sizes are summed.
  const treeDir = join(dir, root);
  const maxEntries = cap('max_files') ?? Infinity;
  const maxTreeBytes = cap('max_bytes') ?? Infinity;
  const maxPathBytes = cap('path_max_bytes') ?? GAME_PATH_MAX_BYTES;
  if (!isDirectory(treeDir)) found.push(`dossier: ${root}/ is missing or not a directory (it is a directory of static files, its index.html at its root)`);
  else {
    const files: { path: string; bytes: number }[] = [];
    const directories: string[] = [];
    const longPaths: string[] = [];
    // The entries in each directory at the tree's root, at any depth: where a count over the cap comes from.
    const under = new Map<string, number>();
    let entries = 0;
    const stack = [''];
    while (stack.length > 0) {
      const rel = stack.pop()!;
      for (const e of listing(rel === '' ? treeDir : join(treeDir, rel), rel === '' ? `${root}/` : `${root}/${rel}/`)) {
        const path = rel === '' ? e.name : `${rel}/${e.name}`;
        const pathBytes = Buffer.byteLength(path);
        if (pathBytes > maxPathBytes) longPaths.push(`dossier cap: ${root}/${path} is a path of ${n(pathBytes)} bytes (max ${n(maxPathBytes)})`);
        entries++;
        const top = path.split('/')[0]!;
        const st = lstatSync(join(treeDir, path));
        if (st.isDirectory()) {
          directories.push(path);
          stack.push(path);
        } else if (st.isFile()) files.push({ path, bytes: st.size });
        else found.push(`dossier: ${root}/${path} is a symbolic link or special file (${root}/ holds plain files and directories only)`);
        if (rel !== '') under.set(top, (under.get(top) ?? 0) + 1);
      }
    }
    found.push(...longPaths.slice(0, 5));
    if (longPaths.length > 5) found.push(`dossier cap: ... and ${n(longPaths.length - 5)} more paths under ${root}/ over ${n(maxPathBytes)} bytes`);
    if (entries > maxEntries) {
      const most = [...under].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([top, count]) => `${root}/${top}/ (${n(count)})`);
      found.push(`dossier cap: ${root}/ has ${n(entries)} files and directories (max ${n(maxEntries)})${most.length > 0 ? `; the most in ${most.join(', ')}` : ''}`);
    }
    const total = files.reduce((sum, f) => sum + f.bytes, 0);
    if (total > maxTreeBytes) {
      const largest = [...files].sort((a, b) => b.bytes - a.bytes).slice(0, 3).map((f) => `${root}/${f.path} (${n(f.bytes)} bytes)`);
      found.push(`dossier cap: ${root}/'s files come to ${n(total)} bytes (max ${n(maxTreeBytes)}); the largest: ${largest.join(', ')}`);
    }
    const index = files.find((f) => f.path === 'index.html');
    if (directories.includes('index.html')) found.push(`dossier: ${root}/index.html is a directory, not the page`);
    else if (index === undefined) found.push(`dossier: ${root}/index.html is missing (the page a browser opens, at ${root}/'s root)`);
    else if (index.bytes > INDEX_HTML_MAX_BYTES) found.push(`dossier cap: ${root}/index.html is ${n(index.bytes)} bytes (max ${n(INDEX_HTML_MAX_BYTES)})`);
  }

  // screenshots/: its plain files whose names do not start with '.', in name order, as buildDossier reads them.
  const shotsDir = join(dir, 'screenshots');
  const maxShots = Math.min(caps.screenshots?.max ?? DOSSIER_MAX_IMAGES, DOSSIER_MAX_IMAGES);
  const maxShotBytes = Math.min(caps.screenshots?.max_bytes ?? DOSSIER_MAX_BYTES, DOSSIER_MAX_BYTES);
  if (!isDirectory(shotsDir)) found.push('dossier: screenshots/ is missing or not a directory (it holds your PNG or JPEG screenshots, the first by name the cover)');
  else {
    const shots = listing(shotsDir, 'screenshots/')
      .filter((e) => e.isFile() && !e.name.startsWith('.'))
      .map((e) => e.name)
      .sort();
    if (shots.length === 0) found.push('dossier: screenshots/ holds no image (the first by name is the cover)');
    if (shots.length > maxShots) found.push(`dossier cap: screenshots/ has ${n(shots.length)} files (max ${n(maxShots)}): ${shots.join(', ')}`);
    const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    for (const name of shots) {
      const path = join(shotsDir, name);
      if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) found.push(`dossier: screenshots/${name}: a name is letters, digits and . _ -, 1 to 128 characters, not starting with . or -`);
      const bytes = lstatSync(path).size;
      if (bytes > maxShotBytes) found.push(`dossier cap: screenshots/${name} is ${n(bytes)} bytes (max ${n(maxShotBytes)})`);
      const head = Buffer.alloc(8);
      const fd = openSync(path, 'r');
      try {
        readSync(fd, head, 0, 8, 0);
      } finally {
        closeSync(fd);
      }
      if (!head.equals(png) && !(head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff)) {
        found.push(`dossier: screenshots/${name} is neither a PNG nor a JPEG (screenshots/ holds only the images: keep a file such as shots.json beside it)`);
      }
    }
  }
  return found;
}

/** What main.ts prints on stderr when buildDossier refuses: every refusal dossierRefusals finds, then buildDossier's own words. */
function refusalReport(dir: string, root: 'game' | 'app', caps: DossierCaps, err: Error): string {
  let found: string[] = [];
  try {
    found = dossierRefusals(dir, root, caps);
  } catch {
    // A file that went away mid-walk: buildDossier's own words below still name what it refused.
  }
  if (found.length === 0) return `main.ts: no dossier.json written: ${err.message}`;
  return [
    `main.ts: no dossier.json written: buildDossier refuses this entry (${found.length === 1 ? '1 reason' : `${found.length} reasons`}):`,
    ...found.map((line) => `  ${line}`),
    `(buildDossier stopped at the first it met: ${err.message})`,
  ].join('\n');
}
