import sharp from "sharp";
import { readFileSync } from "fs";
import { join, dirname } from "path";
import { fileURLToPath } from "url";

var __dirname = dirname(fileURLToPath(import.meta.url));
var root = join(__dirname, "..");
var svgPath = join(root, "public", "icon-512.svg");
var svg = readFileSync(svgPath);

var sizes = [192, 512];
for (var size of sizes) {
  var out = join(root, "public", "icon-" + size + ".png");
  await sharp(svg).resize(size, size).png().toFile(out);
  console.log("Generated " + out);
}
