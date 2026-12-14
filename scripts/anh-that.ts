/**
 * Dựng ảnh thật cho dữ liệu mẫu (thay ảnh giữ chỗ SVG), theo ticket "Thương hiệu & hình ảnh":
 *
 * - Nguồn: `src/db/seed/anh-that.json`, chỉ ảnh Unsplash/Pexels (giấy phép miễn phí của nền tảng),
 *   không lấy ảnh từ web người bán khác. Ghi công tác giả vào `CREDITS.md` (script tự viết lại).
 * - Đặc sản: 4:5, 1280×1600 WebP → `public/anh-mau/dac-san/<slug>.webp` (ảnh nhãn vẫn là SVG tự sinh).
 * - Địa danh: ảnh bìa 16:9, 1600×900 WebP → `public/anh-mau/dia-danh/<slug>.webp`.
 * - Hộp quà: ảnh TẠM tự ghép từ ảnh các món trong hộp (khay đỏ sơn mài, ruy băng vàng đồng), 4:5,
 *   1280×1600 WebP → `public/anh-mau/hop-qua/<slug>.webp`. Chỉ dựng khi mọi món trong hộp có ảnh thật.
 *
 * Ảnh gốc tải về lưu ở `.scratch/anh-goc/` (không commit) để chạy lại không phải tải lại.
 * Chạy: `pnpm data:anh-that`. Sau đó `pnpm data:anh-mau` để dọn SVG không còn dùng.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import sharp from "sharp";
import { DU_LIEU_MAU } from "../src/db/seed/du-lieu-mau";
import { ANH_THAT, type NguonAnh } from "../src/db/seed/anh-that";


const GOC = process.cwd();
const PUBLIC = resolve(GOC, "public/anh-mau");
const CACHE = resolve(GOC, ".scratch/anh-goc");
const MAU = { sonMai: "#5c1a1b", gold: "#d4a84b", bronze: "#b0893a", creamDeep: "#f6efe1" };
const CHAT_LUONG = 78;

async function taiGoc(loai: string, slug: string, n: NguonAnh): Promise<Buffer> {
  const tep = join(CACHE, `${loai}-${slug}.jpg`);
  if (existsSync(tep)) return readFileSync(tep);
  const res = await fetch(n.tai, { headers: { "user-agent": "webdacsan-anh-mau/1.0" } });
  if (!res.ok) throw new Error(`Tải ${loai}/${slug} lỗi ${res.status}: ${n.tai}`);
  const buf = Buffer.from(await res.arrayBuffer());
  mkdirSync(CACHE, { recursive: true });
  writeFileSync(tep, buf);
  return buf;
}

async function catAnh(goc: Buffer, rong: number, cao: number, n: NguonAnh) {
  return sharp(goc)
    .rotate()
    .resize(rong, cao, { fit: "cover", position: n.viTri ?? sharp.strategy.attention })
    .webp({ quality: CHAT_LUONG })
    .toBuffer();
}

/** Ô trong khay hộp quà: 1–2 món một cột, 3 món 2+1, 4 món 2×2. */
function oTrongKhay(n: number, x: number, y: number, w: number, h: number, khe: number) {
  const hang = n <= 2 ? n : 2;
  const caoO = (h - khe * (hang - 1)) / hang;
  const o: { x: number; y: number; w: number; h: number }[] = [];
  for (let r = 0; r < hang; r++) {
    const soCot = n <= 2 ? 1 : r === 0 ? 2 : n - 2;
    const rongO = (w - khe * (soCot - 1)) / soCot;
    for (let c = 0; c < soCot; c++) o.push({ x: x + c * (rongO + khe), y: y + r * (caoO + khe), w: rongO, h: caoO });
  }
  return o.map((v) => ({ x: Math.round(v.x), y: Math.round(v.y), w: Math.round(v.w), h: Math.round(v.h) }));
}

async function ghepHopQua(anhMon: Buffer[]) {
  const [W, H] = [1280, 1600];
  const hop = { x: 110, y: 170, w: 1060, h: 1290 };
  const vien = 46;
  const khe = 22;
  const o = oTrongKhay(anhMon.length, hop.x + vien, hop.y + vien, hop.w - vien * 2, hop.h - vien * 2, khe);
  const anh = await Promise.all(
    anhMon.map(async (b, i) => ({
      input: await sharp(b).resize(o[i].w, o[i].h, { fit: "cover", position: sharp.strategy.attention }).toBuffer(),
      left: o[i].x,
      top: o[i].y,
    })),
  );
  const cx = hop.x + hop.w / 2;
  const cy = hop.y + hop.h / 2;
  const bangRong = 54;
  const nen = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">
    <rect width="${W}" height="${H}" fill="${MAU.creamDeep}"/>
    <ellipse cx="${cx}" cy="${hop.y + hop.h + 34}" rx="${hop.w / 2}" ry="34" fill="#000" opacity="0.12"/>
    <rect x="${hop.x}" y="${hop.y}" width="${hop.w}" height="${hop.h}" rx="22" fill="${MAU.sonMai}"/>
  </svg>`);
  // Ruy băng chia ô: chỉ chạy trong lòng khay, dừng ở mép trong viền đỏ (không lấn lên viền). Nơ ở giữa cạnh trên.
  const noY = hop.y + 8;
  const ruyBang = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">
    <defs><linearGradient id="g" x1="0" x2="1"><stop offset="0" stop-color="${MAU.bronze}"/><stop offset=".5" stop-color="${MAU.gold}"/><stop offset="1" stop-color="${MAU.bronze}"/></linearGradient>
    <linearGradient id="h" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${MAU.bronze}"/><stop offset=".5" stop-color="${MAU.gold}"/><stop offset="1" stop-color="${MAU.bronze}"/></linearGradient></defs>
    <rect x="${cx - bangRong / 2}" y="${hop.y + vien}" width="${bangRong}" height="${hop.h - vien * 2}" fill="url(#g)"/>
    <rect x="${hop.x + vien}" y="${cy - bangRong / 2}" width="${hop.w - vien * 2}" height="${bangRong}" fill="url(#h)"/>
    <g transform="translate(${cx} ${noY})">
      <path d="M0 0 C -60 -120, -210 -110, -190 -30 C -175 25, -70 20, 0 0 Z" fill="${MAU.gold}" stroke="${MAU.bronze}" stroke-width="6"/>
      <path d="M0 0 C 60 -120, 210 -110, 190 -30 C 175 25, 70 20, 0 0 Z" fill="${MAU.gold}" stroke="${MAU.bronze}" stroke-width="6"/>
      <path d="M-14 10 L -80 150 L -40 140 L -20 175 L 6 18 Z" fill="${MAU.bronze}"/>
      <path d="M14 10 L 80 150 L 40 140 L 20 175 L -6 18 Z" fill="${MAU.bronze}"/>
      <circle r="34" fill="${MAU.gold}" stroke="${MAU.bronze}" stroke-width="6"/>
    </g>
  </svg>`);
  return sharp(nen)
    .composite([...anh, { input: ruyBang, left: 0, top: 0 }])
    .webp({ quality: CHAT_LUONG })
    .toBuffer();
}

async function main() {
  const congTrinh: string[] = [];
  const ghiCong = (loai: string, slug: string, n: NguonAnh) =>
    congTrinh.push(
      `| \`public/anh-mau/${loai}/${slug}.webp\` | ${n.tac_gia} | [${n.nguon === "unsplash" ? "Unsplash" : "Pexels"}](${n.trang}) | ${n.nguon === "unsplash" ? "Unsplash License" : "Pexels License"} | ${n.ghiChu ?? ""} |`,
    );

  const anhMon = new Map<string, Buffer>();
  for (const [slug, n] of Object.entries(ANH_THAT["dac-san"])) {
    const goc = await taiGoc("dac-san", slug, n);
    const ra = await catAnh(goc, 1280, 1600, n);
    mkdirSync(join(PUBLIC, "dac-san"), { recursive: true });
    writeFileSync(join(PUBLIC, "dac-san", `${slug}.webp`), ra);
    anhMon.set(slug, ra);
    ghiCong("dac-san", slug, n);
    console.log(`đặc sản  ${slug}  ${Math.round(ra.length / 1024)}KB`);
  }
  for (const [slug, n] of Object.entries(ANH_THAT["dia-danh"])) {
    const ra = await catAnh(await taiGoc("dia-danh", slug, n), 1600, 900, n);
    mkdirSync(join(PUBLIC, "dia-danh"), { recursive: true });
    writeFileSync(join(PUBLIC, "dia-danh", `${slug}.webp`), ra);
    ghiCong("dia-danh", slug, n);
    console.log(`địa danh ${slug}  ${Math.round(ra.length / 1024)}KB`);
  }
  for (const h of DU_LIEU_MAU.hopQua) {
    const mon = [...new Set(h.thanhPhan.map((t) => t.dacSan))];
    if (!mon.every((m) => anhMon.has(m))) {
      console.log(`hộp quà  ${h.slug}  bỏ qua (có món chưa có ảnh thật)`);
      continue;
    }
    const ra = await ghepHopQua(mon.map((m) => anhMon.get(m)!));
    mkdirSync(join(PUBLIC, "hop-qua"), { recursive: true });
    writeFileSync(join(PUBLIC, "hop-qua", `${h.slug}.webp`), ra);
    console.log(`hộp quà  ${h.slug}  ${Math.round(ra.length / 1024)}KB (ảnh ghép tạm)`);
  }

  writeFileSync(
    resolve(GOC, "CREDITS.md"),
    `# Nguồn ảnh

Ảnh sản phẩm và ảnh bìa Địa danh trong dữ liệu mẫu lấy từ Unsplash và Pexels, dùng theo giấy phép miễn phí của
từng nền tảng ([Unsplash License](https://unsplash.com/license), [Pexels License](https://www.pexels.com/license/)).
Đây là ảnh minh hoạ cho dữ liệu mẫu, không phải ảnh sản phẩm thật của cửa hàng; ảnh có thể chỉ gần đúng món.

Ảnh Hộp quà (\`public/anh-mau/hop-qua/*.webp\`) là ảnh tạm, tự ghép từ ảnh các món bên dưới.
Ảnh nhãn (\`*-nhan.svg\`) và các ảnh giữ chỗ SVG còn lại do \`scripts/sinh-anh-mau.ts\` tự sinh.

## Quy tắc

- Chỉ dùng ảnh tự chụp, hoặc ảnh từ **Unsplash** / **Pexels** theo giấy phép của họ.
- Mỗi ảnh lấy từ Unsplash/Pexels phải có trong danh sách dưới đây: tệp, tác giả, link gốc, giấy phép.
- **Không bao giờ** dùng ảnh của người bán khác (sàn TMĐT, website, mạng xã hội), kể cả khi cùng loại hàng (đặc tả mục 14).

## Danh sách

Tệp này do \`pnpm data:anh-that\` viết lại; sửa nguồn ở \`src/db/seed/anh-that.json\`.

| Tệp | Tác giả | Nguồn | Giấy phép | Ghi chú |
|---|---|---|---|---|
${congTrinh.join("\n")}
`,
  );
  console.log("Đã viết CREDITS.md");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
