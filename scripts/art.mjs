// Builds the web versions of the illustration from the source in /design.
//   node scripts/art.mjs
// Uses sharp, which Next.js already installs.
import sharp from "sharp";

const source = "design/desert-nomad-source.png";
const { width, height } = await sharp(source).metadata();

// The full scene, for the Start screen. Two widths for small and large screens.
await sharp(source).webp({ quality: 84 }).toFile("public/art/desert-nomad.webp");
await sharp(source).resize({ width: 1100 }).webp({ quality: 82 }).toFile("public/art/desert-nomad-1100.webp");

// The nomad alone, for the finish screen. Cropped around the figure and the
// sun arch behind it.
const crop = {
  left: Math.round(width * 0.622),
  top: Math.round(height * 0.03),
  width: Math.round(width * 0.366),
  height: Math.round(height * 0.925),
};
await sharp(source).extract(crop).resize({ width: 640 }).webp({ quality: 84 }).toFile("public/art/nomad.webp");

console.log("wrote public/art/desert-nomad.webp, desert-nomad-1100.webp, nomad.webp");
