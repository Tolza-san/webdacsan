/**
 * Sinh ảnh giữ chỗ (SVG) cho mọi URL ảnh có trong dữ liệu mẫu `DU_LIEU_MAU` (đặc tả mục 14).
 *
 * - Đặc sản và Hộp quà: 4:5, 800×1000. Ảnh nhãn (`…-nhan.svg`): thẻ nhãn "Ảnh nhãn" + tên.
 * - Địa danh: ảnh bìa 16:9, 1600×900.
 * - Nền một màu thuộc bảng màu thương hiệu, chọn theo slug (cùng slug → cùng màu), emoji to, tên
 *   viết bằng font serif ở giữa.
 * - Xoá các tệp `.svg` cũ trong các thư mục ảnh mẫu không còn được tham chiếu.
 *
 * Chạy: `pnpm data:anh-mau`. Chạy lại với cùng dữ liệu cho ra đúng cùng các tệp. Ảnh được commit.
 */
import { mkdirSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { DU_LIEU_MAU } from "../src/db/seed/du-lieu-mau";

const THU_MUC_PUBLIC = resolve(process.cwd(), "public");
const THU_MUC_ANH = ["dac-san", "hop-qua", "dia-danh"] as const;
type Loai = (typeof THU_MUC_ANH)[number];

const MAU = {
  navy: "#14213d",
  gold: "#d4a84b",
  bronze: "#b0893a",
  cream: "#fffdf8",
  creamDeep: "#f6efe1",
};

const FONT_SERIF = "'Playfair Display', Georgia, 'Times New Roman', serif";
const FONT_SANS = "'Be Vietnam Pro', 'Segoe UI', Arial, sans-serif";

const EMOJI_THEO_SLUG: Record<string, string> = {
  // Đặc sản
  "keo-dua-ben-tre": "🥥",
  "banh-pia-soc-trang": "🥮",
  "me-xung-hue": "🍬",
  "o-mai-mo-ha-noi": "🍑",
  "tra-tan-cuong-thai-nguyen": "🍵",
  "tra-sen-tay-ho": "🪷",
  "ca-phe-cau-dat": "☕",
  "tra-atiso-da-lat": "🌿",
  "kho-muc-phu-quoc": "🦑",
  "mam-ruoc-hue": "🦐",
  "mam-tom-chua-hue": "🦐",
  "kho-ca-chi-vang-phan-thiet": "🐟",
  "nuoc-mam-phu-quoc": "🫙",
  "tieu-den-phu-quoc": "🧂",
  "tuong-nam-dan": "🫘",
  "mac-khen-tay-bac": "🌰",
  "dau-tay-say-deo-da-lat": "🍓",
  "hong-treo-gio-da-lat": "🍊",
  "dua-say-ben-tre": "🥥",
  "thanh-long-say-phan-thiet": "🐉",
  // Địa danh
  "ha-noi": "🏮",
  "thai-nguyen": "🍃",
  "tay-bac": "⛰️",
  "nghe-an": "🌾",
  hue: "🛶",
  "da-lat": "🌲",
  "phan-thiet": "🏖️",
  "soc-trang": "🛕",
  "ben-tre": "🌴",
  "phu-quoc": "🏝️",
  // Hộp quà
  "hop-qua-ba-mien": "🎁",
  "hop-qua-tet-sum-vay": "🧧",
  "hop-qua-vi-bien": "🌊",
  "hop-qua-da-lat": "🌸",
};

const EMOJI_THEO_DANH_MUC: Record<string, string> = {
  "banh-mut-keo": "🍬",
  "tra-ca-phe": "🍵",
  "kho-mam": "🐟",
  "gia-vi-nuoc-cham": "🧂",
  "hat-trai-cay-say": "🥜",
};

const EMOJI_MAC_DINH: Record<Loai, string> = { "dac-san": "🧺", "hop-qua": "🎁", "dia-danh": "📍" };

type AnhCanSinh = {
  url: string;
  loai: Loai;
  nhan: boolean;
  slug: string;
  ten: string;
  emoji: string;
};

// ── Tiện ích ────────────────────────────────────────────────────────

function escapeXml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

/** FNV-1a 32 bit: băm ổn định để chọn màu theo slug. */
function bam(s: string): number {
  let h = 0x811c9dc5;
  for (const ch of s) {
    h ^= ch.codePointAt(0)!;
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h;
}

function tron(a: string, b: string, t: number): string {
  const kenh = (hex: string, i: number) => parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16);
  const ra = [0, 1, 2].map((i) => Math.round(kenh(a, i) * (1 - t) + kenh(b, i) * t));
  return `#${ra.map((v) => v.toString(16).padStart(2, "0")).join("")}`;
}

type BoMau = { nen: string; diem: string; chu: string; chuPhu: string };

/** Các tông nền trong họ màu thương hiệu, mỗi tông kèm màu chữ đủ tương phản. */
const BO_MAU: BoMau[] = [
  { nen: MAU.navy, diem: tron(MAU.navy, MAU.gold, 0.25), chu: MAU.cream, chuPhu: MAU.gold },
  { nen: tron(MAU.navy, MAU.cream, 0.12), diem: MAU.navy, chu: MAU.cream, chuPhu: MAU.gold },
  { nen: MAU.gold, diem: tron(MAU.gold, MAU.cream, 0.35), chu: MAU.navy, chuPhu: MAU.navy },
  { nen: tron(MAU.gold, MAU.cream, 0.55), diem: tron(MAU.gold, MAU.cream, 0.2), chu: MAU.navy, chuPhu: MAU.bronze },
  { nen: MAU.bronze, diem: tron(MAU.bronze, MAU.gold, 0.5), chu: MAU.navy, chuPhu: MAU.navy },
  { nen: MAU.creamDeep, diem: tron(MAU.creamDeep, MAU.gold, 0.35), chu: MAU.navy, chuPhu: MAU.bronze },
  { nen: MAU.cream, diem: MAU.creamDeep, chu: MAU.navy, chuPhu: MAU.bronze },
  { nen: tron(MAU.bronze, MAU.cream, 0.6), diem: tron(MAU.bronze, MAU.cream, 0.3), chu: MAU.navy, chuPhu: MAU.navy },
];

function boMauCho(slug: string): BoMau {
  return BO_MAU[bam(slug) % BO_MAU.length];
}

/** Ngắt tên thành các dòng, mỗi dòng tối đa `toiDa` ký tự (không cắt giữa từ). */
function ngatDong(ten: string, toiDa: number): string[] {
  const dong: string[] = [];
  let hienTai = "";
  for (const tu of ten.split(/\s+/)) {
    if (hienTai && (hienTai + " " + tu).length > toiDa) {
      dong.push(hienTai);
      hienTai = tu;
    } else {
      hienTai = hienTai ? `${hienTai} ${tu}` : tu;
    }
  }
  if (hienTai) dong.push(hienTai);
  return dong;
}

function khoiChu(
  dong: string[],
  x: number,
  yGiua: number,
  coChu: number,
  mau: string,
  font: string,
  dam = 700,
): string {
  const cao = coChu * 1.2;
  const y0 = yGiua - ((dong.length - 1) * cao) / 2;
  const tspan = dong
    .map((d, i) => `<tspan x="${x}" y="${Math.round(y0 + i * cao)}">${escapeXml(d)}</tspan>`)
    .join("");
  return `<text font-family="${escapeXml(font)}" font-size="${coChu}" font-weight="${dam}" fill="${mau}" text-anchor="middle" dominant-baseline="middle">${tspan}</text>`;
}

function svg(rong: number, cao: number, ten: string, noiDung: string[]): string {
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${rong}" height="${cao}" viewBox="0 0 ${rong} ${cao}" role="img" aria-label="${escapeXml(ten)}">`,
    ...noiDung.map((d) => `  ${d}`),
    "</svg>",
    "",
  ].join("\n");
}

// ── Vẽ ──────────────────────────────────────────────────────────────

function veAnhChinh(a: AnhCanSinh): string {
  const m = boMauCho(a.slug);
  const bia = a.loai === "dia-danh";
  const [w, h] = bia ? [1600, 900] : [800, 1000];
  const cx = w / 2;
  const banKinh = bia ? 210 : 230;
  const yEmoji = bia ? 330 : 400;
  const nhanLoai = a.loai === "hop-qua" ? "Hộp quà" : a.loai === "dia-danh" ? "Địa danh" : "Đặc sản";
  const dong = ngatDong(a.ten, bia ? 24 : 16);
  const coChu = bia ? 96 : 64;
  const yTen = bia ? 690 : 790;
  return svg(w, h, a.ten, [
    `<rect width="${w}" height="${h}" fill="${m.nen}"/>`,
    `<rect x="24" y="24" width="${w - 48}" height="${h - 48}" fill="none" stroke="${m.chuPhu}" stroke-opacity="0.45" stroke-width="2"/>`,
    `<circle cx="${cx}" cy="${yEmoji}" r="${banKinh}" fill="${m.diem}"/>`,
    `<text x="${cx}" y="${yEmoji}" font-size="${bia ? 220 : 240}" text-anchor="middle" dominant-baseline="central">${escapeXml(a.emoji)}</text>`,
    khoiChu(dong, cx, yTen, coChu, m.chu, FONT_SERIF),
    `<text x="${cx}" y="${h - 60}" font-family="${escapeXml(FONT_SANS)}" font-size="${bia ? 30 : 24}" letter-spacing="4" fill="${m.chuPhu}" text-anchor="middle">${escapeXml(`${nhanLoai.toUpperCase()} · ẢNH MINH HOẠ`)}</text>`,
  ]);
}

function veAnhNhan(a: AnhCanSinh): string {
  const m = boMauCho(a.slug);
  const [w, h] = [800, 1000];
  const the = { x: 120, y: 150, w: 560, h: 700 };
  const cx = w / 2;
  const dongGiaLap = [0, 1, 2, 3, 4, 5].map((i) => {
    const y = 560 + i * 40;
    const dai = [420, 380, 440, 300, 400, 260][i];
    return `<rect x="${cx - 220}" y="${y}" width="${dai}" height="14" rx="7" fill="${MAU.navy}" fill-opacity="0.15"/>`;
  });
  return svg(w, h, `Nhãn sản phẩm ${a.ten}`, [
    `<rect width="${w}" height="${h}" fill="${m.nen}"/>`,
    `<rect x="${the.x + 10}" y="${the.y + 12}" width="${the.w}" height="${the.h}" rx="18" fill="${MAU.navy}" fill-opacity="0.18"/>`,
    `<rect x="${the.x}" y="${the.y}" width="${the.w}" height="${the.h}" rx="18" fill="${MAU.cream}" stroke="${MAU.bronze}" stroke-width="4"/>`,
    `<rect x="${the.x + 20}" y="${the.y + 20}" width="${the.w - 40}" height="${the.h - 40}" rx="10" fill="none" stroke="${MAU.gold}" stroke-width="2" stroke-dasharray="8 6"/>`,
    `<text x="${cx}" y="${the.y + 90}" font-family="${escapeXml(FONT_SANS)}" font-size="28" font-weight="600" letter-spacing="6" fill="${MAU.bronze}" text-anchor="middle">ẢNH NHÃN</text>`,
    `<text x="${cx}" y="${the.y + 190}" font-size="110" text-anchor="middle" dominant-baseline="central">${escapeXml(a.emoji)}</text>`,
    khoiChu(ngatDong(a.ten, 18), cx, 450, 46, MAU.navy, FONT_SERIF),
    ...dongGiaLap,
    `<text x="${cx}" y="${the.y + the.h + 70}" font-family="${escapeXml(FONT_SANS)}" font-size="22" fill="${m.chu}" text-anchor="middle">Thay bằng ảnh chụp nhãn thật, đọc rõ chữ</text>`,
  ]);
}

// ── Thu thập ảnh từ dữ liệu ─────────────────────────────────────────

function thuThap(): AnhCanSinh[] {
  const theoUrl = new Map<string, AnhCanSinh>();
  const them = (url: string, ten: string, emoji: string) => {
    const m = /^\/anh-mau\/(dac-san|hop-qua|dia-danh)\/([a-z0-9-]+)\.svg$/.exec(url);
    if (!m) throw new Error(`URL ảnh mẫu không đúng dạng: ${url}`);
    const loai = m[1] as Loai;
    const nhan = m[2].endsWith("-nhan");
    const slug = nhan ? m[2].slice(0, -"-nhan".length) : m[2];
    if (!theoUrl.has(url)) theoUrl.set(url, { url, loai, nhan, slug, ten, emoji });
  };

  for (const d of DU_LIEU_MAU.diaDanh) {
    them(d.anhBia, d.ten, EMOJI_THEO_SLUG[d.slug] ?? EMOJI_MAC_DINH["dia-danh"]);
  }
  for (const s of DU_LIEU_MAU.dacSan) {
    const emoji = EMOJI_THEO_SLUG[s.slug] ?? EMOJI_THEO_DANH_MUC[s.danhMuc] ?? EMOJI_MAC_DINH["dac-san"];
    for (const a of s.anh) them(a.url, s.ten, emoji);
    for (const q of s.quyCach) if (q.anh) them(q.anh, `${s.ten} – ${q.ten}`, emoji);
  }
  for (const h of DU_LIEU_MAU.hopQua) {
    const emoji = EMOJI_THEO_SLUG[h.slug] ?? EMOJI_MAC_DINH["hop-qua"];
    for (const a of h.anh) them(a.url, h.ten, emoji);
  }
  return [...theoUrl.values()].sort((a, b) => a.url.localeCompare(b.url));
}

function main() {
  const anh = thuThap();
  const canGiu = new Set(anh.map((a) => join(THU_MUC_PUBLIC, a.url)));

  for (const thuMuc of THU_MUC_ANH) mkdirSync(join(THU_MUC_PUBLIC, "anh-mau", thuMuc), { recursive: true });

  for (const a of anh) {
    writeFileSync(join(THU_MUC_PUBLIC, a.url), a.nhan ? veAnhNhan(a) : veAnhChinh(a), "utf8");
  }

  let daXoa = 0;
  for (const thuMuc of THU_MUC_ANH) {
    const duongDan = join(THU_MUC_PUBLIC, "anh-mau", thuMuc);
    for (const tep of readdirSync(duongDan)) {
      const day = join(duongDan, tep);
      if (tep.endsWith(".svg") && !canGiu.has(day)) {
        rmSync(day);
        daXoa++;
      }
    }
  }

  console.log(`✓ Đã sinh ${anh.length} ảnh mẫu trong public/anh-mau/ (xoá ${daXoa} tệp cũ).`);
}

main();
