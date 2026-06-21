// Generate PWA icons (192, 512, apple-touch, favicon) from logo.svg using sharp.
// Run: npx tsx scripts/gen-icons.ts
import sharp from "sharp";
import { resolve } from "path";
import { mkdirSync, existsSync } from "fs";

const pubDir = resolve(process.cwd(), "public");
const svgPath = resolve(pubDir, "logo.svg");
mkdirSync(pubDir, { recursive: true });

if (!existsSync(svgPath)) {
  console.error("logo.svg not found");
  process.exit(1);
}

// Background color to make a solid square icon (emerald-600 #059669)
const BG = { r: 5, g: 150, b: 105, alpha: 1 };

async function gen(size: number, name: string, withBg: boolean) {
  const pipeline = sharp(svgPath, { density: 384 }).resize(size, size, {
    fit: "contain",
    background: { r: 0, g: 0, b: 0, alpha: 0 },
  });
  const input = await pipeline.png().toBuffer();

  const out = withBg
    ? sharp({
        create: {
          width: size,
          height: size,
          channels: 4,
          background: BG,
        },
      })
        .composite([{ input, blend: "over" }])
        .png()
    : sharp(input);

  await out.toFile(resolve(pubDir, name));
  console.log("generated", name);
}

async function genMaskable(size: number, name: string) {
  // maskable: padding so logo sits in safe zone (~60% centered)
  const inner = Math.round(size * 0.6);
  const offset = Math.round((size - inner) / 2);
  const logo = await sharp(svgPath, { density: 384 })
    .resize(inner, inner, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .png()
    .toBuffer();

  await sharp({
    create: { width: size, height: size, channels: 4, background: BG },
  })
    .composite([{ input: logo, blend: "over", top: offset, left: offset }])
    .png()
    .toFile(resolve(pubDir, name));
  console.log("generated", name);
}

(async () => {
  await genMaskable(192, "icon-192.png");
  await genMaskable(512, "icon-512.png");
  await gen(180, "apple-touch-icon.png", true);
  await gen(32, "favicon-32.png", true);
  await gen(16, "favicon-16.png", true);
  console.log("done");
})();
