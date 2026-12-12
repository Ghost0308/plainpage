import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i += 1) {
    c ^= buf[i];
    for (let k = 0; k < 8; k += 1) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
  }
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, "ascii");
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

function makePng(size) {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const stride = 1 + size * 4;
  const raw = Buffer.alloc(stride * size);
  const pad = Math.max(2, Math.floor(size * 0.14));
  const lineH = Math.max(1, Math.floor(size * 0.1));

  for (let y = 0; y < size; y += 1) {
    const rowStart = y * stride;
    raw[rowStart] = 0; // filter none
    for (let x = 0; x < size; x += 1) {
      const idx = rowStart + 1 + x * 4;
      const inInnerCard =
        x >= pad && x < size - pad && y >= pad && y < size - pad;
      const isStripe =
        inInnerCard &&
        x >= pad * 1.8 &&
        x < size - pad * 1.8 &&
        (Math.abs(y - Math.floor(size * 0.36)) < lineH ||
          Math.abs(y - Math.floor(size * 0.54)) < lineH ||
          (Math.abs(y - Math.floor(size * 0.72)) < lineH && x < size * 0.68));

      if (isStripe) {
        // Forest green #14533c
        raw[idx] = 0x14;
        raw[idx + 1] = 0x53;
        raw[idx + 2] = 0x3c;
        raw[idx + 3] = 255;
      } else if (inInnerCard) {
        // Warm paper #faf8f2
        raw[idx] = 0xfa;
        raw[idx + 1] = 0xf8;
        raw[idx + 2] = 0xf2;
        raw[idx + 3] = 255;
      } else {
        // Deep forest border #14533c
        raw[idx] = 0x14;
        raw[idx + 1] = 0x53;
        raw[idx + 2] = 0x3c;
        raw[idx + 3] = 255;
      }
    }
  }

  const compressed = zlib.deflateSync(raw);
  return Buffer.concat([
    signature,
    chunk("IHDR", ihdr),
    chunk("IDAT", compressed),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

const outDir = path.resolve("public/icons");
fs.mkdirSync(outDir, { recursive: true });
for (const size of [16, 48, 128]) {
  fs.writeFileSync(path.join(outDir, `icon${size}.png`), makePng(size));
}
console.log("Generated icons 16, 48, 128 in public/icons/");
