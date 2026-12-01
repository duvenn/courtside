import { mkdir, writeFile, stat } from "node:fs/promises";
import { dirname, resolve } from "node:path";

const url = "https://models.vinish.dev/animations/mannequin-man.glb";
const destination = resolve("public/models/courtside-player.glb");

await mkdir(dirname(destination), { recursive: true });
const response = await fetch(url);
if (!response.ok) {
  throw new Error(`Could not download the Courtside player model: HTTP ${response.status}`);
}
const bytes = Buffer.from(await response.arrayBuffer());
if (bytes.length < 100_000 || bytes.toString("ascii", 0, 4) !== "glTF") {
  throw new Error("The downloaded player model is not a valid GLB file.");
}
await writeFile(destination, bytes);
const info = await stat(destination);
console.log(`Downloaded Courtside player model (${(info.size / 1024 / 1024).toFixed(2)} MB)`);
