import { mkdir, writeFile, stat } from "node:fs/promises";
import { dirname, resolve } from "node:path";

const destinationDir = resolve("public/models");
await mkdir(destinationDir, { recursive: true });

async function downloadModel(name, urls, minBytes = 10_000) {
  const destination = resolve(destinationDir, name);
  const failures = [];
  for (const url of urls) {
    try {
      const response = await fetch(url);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const bytes = Buffer.from(await response.arrayBuffer());
      if (bytes.length < minBytes || bytes.toString("ascii", 0, 4) !== "glTF") {
        throw new Error("response was not a valid GLB file");
      }
      await writeFile(destination, bytes);
      const info = await stat(destination);
      console.log(`Downloaded ${name} from ${new URL(url).pathname} (${(info.size / 1024 / 1024).toFixed(2)} MB)`);
      return;
    } catch (error) {
      failures.push(`${url}: ${error.message}`);
    }
  }
  throw new Error(`Could not download ${name}. Tried:\n${failures.join("\n")}`);
}

await downloadModel("courtside-player.glb", [
  "https://models.vinish.dev/athletes/basketball-player.glb",
  "https://models.vinish.dev/animations/mannequin-man.glb",
], 100_000);

await downloadModel("courtside-basketball.glb", [
  "https://models.vinish.dev/sports/basketball.glb",
], 10_000);

await downloadModel("courtside-hoop.glb", [
  "https://models.vinish.dev/sports/basketball-hoop.glb",
], 10_000);
