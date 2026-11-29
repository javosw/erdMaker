import { createHash } from "node:crypto";
import {
  chmodSync,
  copyFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { basename, dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
import { createInterface } from "node:readline/promises";

const appRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const repoRoot = resolve(appRoot, "..");
const releaseDir = join(repoRoot, "release", "linux");
const bundleRoot = join(appRoot, "src-tauri", "target", "release", "bundle");
const appImageDir = join(bundleRoot, "appimage");
const appDir = join(appImageDir, "ERD Maker.AppDir");
const packageJson = JSON.parse(readFileSync(join(appRoot, "package.json"), "utf8"));
const version = packageJson.version;

const TARGETS = ["appimage", "deb", "rpm"];
const args = process.argv.slice(2);
const packageOnly = args.includes("--package-only");
const help = args.includes("--help") || args.includes("-h");

function usage() {
  console.log(`Usage: npm run release -- [options]

Options:
  --targets <list>   Comma-separated targets: appimage, deb, rpm, all.
                     Default: appimage
  --package-only     Reuse the existing Rust/bundle output; do not recompile.
  -h, --help         Show this help.

Examples:
  npm run release
  npm run release -- --targets appimage
  npm run release -- --targets appimage,deb
  npm run release:appimage
  npm run release -- --targets appimage --package-only
`);
}

function parseTargets(value) {
  if (!value || value === "all") return [...TARGETS];
  const selected = value
    .split(",")
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean);
  const invalid = selected.filter((item) => !TARGETS.includes(item));
  if (invalid.length) throw new Error(`Unknown target(s): ${invalid.join(", ")}`);
  return [...new Set(selected)];
}

async function chooseTargets() {
  const valueIndex = args.indexOf("--targets");
  if (valueIndex >= 0) return parseTargets(args[valueIndex + 1]);
  if (!process.stdin.isTTY) return ["appimage"];

  console.log(`Select release targets for ERD Maker ${version}:`);
  console.log("  1) AppImage");
  console.log("  2) deb");
  console.log("  3) rpm");
  console.log("  4) all");
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  try {
    const answer = (await rl.question("Targets [1]: ")).trim() || "1";
    if (answer === "4") return [...TARGETS];
    const indexes = answer.split(/[,\s]+/).filter(Boolean);
    const selected = indexes.map((index) => {
      const target = TARGETS[Number(index) - 1];
      if (!target) throw new Error(`Invalid selection: ${index}`);
      return target;
    });
    return [...new Set(selected)];
  } finally {
    rl.close();
  }
}

function run(command, commandArgs, options = {}) {
  const result = spawnSync(command, commandArgs, {
    cwd: appRoot,
    env: { ...process.env, ...options.env },
    stdio: "inherit",
  });
  if (result.error) throw result.error;
  return result.status ?? 1;
}

function findArtifact(target) {
  const dir = join(bundleRoot, target === "appimage" ? "appimage" : target);
  if (!existsSync(dir)) return null;
  const extension = target === "appimage" ? ".AppImage" : target === "deb" ? ".deb" : ".rpm";
  const file = readdirSync(dir)
    .filter((name) => name.endsWith(extension))
    .sort()
    .at(-1);
  return file ? join(dir, file) : null;
}

function destinationName(target, source) {
  if (target === "appimage") return `erdmaker-offline_${version}_amd64.AppImage`;
  if (target === "deb") return `erdmaker-offline_${version}_amd64.deb`;
  return `erdmaker-offline-${version}-1.x86_64.rpm`;
}

function findAppImageTool() {
  if (process.env.APPIMAGETOOL) return process.env.APPIMAGETOOL;
  if (existsSync("/tmp/appimagetool")) return "/tmp/appimagetool";
  return "appimagetool";
}

function packageAppImage() {
  if (!existsSync(appDir)) {
    throw new Error(`AppDir not found: ${appDir}`);
  }
  run("chmod", ["-R", "a+rX", appDir]);
  const appRun = join(appDir, "AppRun");
  if (existsSync(appRun)) chmodSync(appRun, 0o755);
  const tool = findAppImageTool();
  const output = join(appImageDir, `ERD Maker_${version}_amd64.AppImage`);
  console.log(`Packaging AppImage with ${tool}`);
  const status = run(
    tool,
    ["--appimage-extract-and-run", appDir, output],
    { env: { ARCH: "x86_64" } },
  );
  if (status !== 0) {
    throw new Error(
      "appimagetool failed. Install it or set APPIMAGETOOL to its path.",
    );
  }
}

function build(targets) {
  console.log(`Building frontend + Rust for: ${targets.join(", ")}`);
  const buildStatus = run("npm", ["run", "build"]);
  if (buildStatus !== 0) throw new Error("Frontend build failed.");

  for (const target of targets) {
    const previous = findArtifact(target);
    if (previous) rmSync(previous, { force: true });
  }

  const tauri = join(appRoot, "node_modules", ".bin", "tauri");
  const tauriStatus = run(tauri, ["build", "--bundles", targets.join(",")]);
  const needsAppImage = targets.includes("appimage");
  if (tauriStatus !== 0 && !needsAppImage) {
    throw new Error(`Tauri bundle failed with exit code ${tauriStatus}.`);
  }
  if (needsAppImage && !existsSync(join(appImageDir, `ERD Maker_${version}_amd64.AppImage`))) {
    packageAppImage();
  }
  for (const target of targets) {
    if (!findArtifact(target)) {
      throw new Error(`Build did not produce a ${target} artifact.`);
    }
  }
}

function packageTargets(targets) {
  mkdirSync(releaseDir, { recursive: true });
  const copied = [];
  for (const target of targets) {
    const source = findArtifact(target);
    if (!source) throw new Error(`No ${target} artifact found under ${bundleRoot}.`);
    const destination = join(releaseDir, destinationName(target, source));
    copyFileSync(source, destination);
    copied.push(destination);
    console.log(`Copied ${basename(source)} -> ${destination}`);
  }

  const files = readdirSync(releaseDir)
    .filter((name) => /\.(AppImage|deb|rpm)$/.test(name))
    .sort();
  const lines = files.map((name) => {
    const path = join(releaseDir, name);
    const hash = createHash("sha256").update(readFileSync(path)).digest("hex");
    return `${hash}  ${name}`;
  });
  const sumsPath = join(releaseDir, "SHA256SUMS");
  writeFileSync(sumsPath, `${lines.join("\n")}\n`);
  console.log(`Updated ${sumsPath} (${files.length} artifacts)`);
  return copied;
}

async function main() {
  if (help) {
    usage();
    return;
  }
  const targets = await chooseTargets();
  if (!targets.length) throw new Error("No targets selected.");
  if (!packageOnly) build(targets);
  const copied = packageTargets(targets);
  console.log("\nRelease artifacts:");
  for (const file of copied) console.log(`  ${file}`);
}

main().catch((error) => {
  console.error(`\nRelease failed: ${error.message}`);
  process.exit(1);
});
