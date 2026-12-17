import sharp from "sharp";
import { readFileSync, mkdirSync } from "node:fs";

const mark = readFileSync("public/brand/tourset-mark.svg");
mkdirSync("assets", { recursive: true });

async function markAt(width) {
  return sharp(mark, { density: 900 }).resize({ width }).png().toBuffer();
}

async function compose({ size, background, markWidth, out }) {
  const markBuf = await markAt(markWidth);
  await sharp({
    create: { width: size, height: size, channels: 4, background },
  })
    .composite([{ input: markBuf, gravity: "center" }])
    .png()
    .toFile(out);
  console.log("wrote", out);
}

await compose({ size: 1024, background: "#ffffff", markWidth: 640, out: "assets/icon.png" });
await compose({ size: 1024, background: "rgba(255,255,255,0)", markWidth: 560, out: "assets/icon-foreground.png" });
await sharp({
  create: { width: 1024, height: 1024, channels: 4, background: "#ffffff" },
})
  .png()
  .toFile("assets/icon-background.png");
await compose({ size: 2732, background: "#ffffff", markWidth: 900, out: "assets/splash.png" });
console.log("done");
