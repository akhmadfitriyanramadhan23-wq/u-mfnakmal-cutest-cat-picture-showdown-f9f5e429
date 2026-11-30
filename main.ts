// Cutest Cat Picture Showdown — entry program.
//
// Writes one AI-generated picture of a cat (cat.png, generated fresh in
// the build session: a tiny ginger kitten peeking over a soft cream
// knitted blanket in warm morning light) to /output/entry.png.
//
// Node 22+, standard library only, no network, deterministic: the same
// input bytes always produce the same output bytes.

import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const MAX_BYTES = 1_048_576; // gate: at most 1 MiB
const MAX_DIMENSION = 1024; // gate: at most 1024 by 1024 pixels
const OUTPUT_PATH = "/output/entry.png";

function fail(message: string): never {
  throw new Error(`entry: ${message}`);
}

function pngDimensions(bytes: Buffer): { width: number; height: number } {
  // PNG signature (8 bytes) + IHDR chunk: length (4) + "IHDR" (4) +
  // width (4, big-endian) + height (4, big-endian).
  const signature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  if (bytes.length < 33 || !bytes.subarray(0, 8).equals(signature)) {
    fail("cat.png is not a PNG file (bad signature)");
  }
  if (bytes.toString("ascii", 12, 16) !== "IHDR") {
    fail("cat.png has no IHDR chunk where one is expected");
  }
  const width = bytes.readUInt32BE(16);
  const height = bytes.readUInt32BE(20);
  return { width, height };
}

function main(): void {
  const here = dirname(fileURLToPath(import.meta.url));
  const sourcePath = join(here, "cat.png");

  const bytes = readFileSync(sourcePath);
  if (bytes.length === 0) {
    fail("cat.png is empty");
  }
  if (bytes.length > MAX_BYTES) {
    fail(`cat.png is ${bytes.length} bytes, over the 1 MiB gate`);
  }
  const { width, height } = pngDimensions(bytes);
  if (width === 0 || height === 0) {
    fail("cat.png has a zero dimension");
  }
  if (width > MAX_DIMENSION || height > MAX_DIMENSION) {
    fail(`cat.png is ${width}x${height}, over the 1024x1024 gate`);
  }

  mkdirSync(dirname(OUTPUT_PATH), { recursive: true });
  writeFileSync(OUTPUT_PATH, bytes);

  // Read the file back and confirm the write landed byte-identical.
  const written = readFileSync(OUTPUT_PATH);
  if (!written.equals(bytes)) {
    fail("read-back of /output/entry.png differs from cat.png");
  }

  const sha256 = createHash("sha256").update(bytes).digest("hex");
  console.log(`wrote ${OUTPUT_PATH}`);
  console.log(`size: ${bytes.length} bytes`);
  console.log(`dimensions: ${width}x${height}`);
  console.log(`sha256: ${sha256}`);
}

main();
