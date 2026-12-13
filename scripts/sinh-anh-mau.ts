/**
 * Sinh ảnh giữ chỗ (SVG) cho mọi URL ảnh có trong dữ liệu mẫu `DU_LIEU_MAU` (đặc tả mục 14).
 *
 * - Đặc sản và Hộp quà: 4:5, 800×1000. Ảnh nhãn (`…-nhan.svg`): thẻ nhãn giả lập (emoji + các dòng kẻ).
 * - Địa danh: ảnh bìa 16:9, 1600×900.
 * - Theo prototype C/M2: nền pastel một màu chọn theo slug (cùng slug → cùng màu), một emoji ở
 *   chính giữa. Không có chữ: ảnh SVG nhúng bằng <img> không dùng được font của web, font hệ thống
 *   dựng dấu tiếng Việt sai; tên món đã hiện ngay cạnh ảnh. Emoji ở chính giữa để khi ảnh bị cắt
 *   (object-cover vào khung ngang, ví dụ ảnh lớn trang chủ) vẫn thấy đủ.
 * - Xoá các tệp `.svg` cũ trong các thư mục ảnh mẫu không còn được tham chiếu.
 * - Bỏ qua URL `.webp`: ảnh thật (Unsplash/Pexels) và ảnh ghép Hộp quà do `scripts/anh-that.ts` dựng.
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

/** Nền pastel ấm như prototype C/M2 (kem, mơ, đào, trà xanh, đất nhạt). */
const NEN_PASTEL = [
  "#f5e6c8", // kem bơ
  "#f2dcb5", // mơ
  "#efe3c4", // vàng rơm nhạt
  "#f0d4c4", // đào
  "#e8d8c4", // đất nhạt
  "#dfe6cc", // trà xanh nhạt
  "#e3d9cc", // be xám
  "#ecd9c6", // quế nhạt
];

function nenCho(slug: string): string {
  return NEN_PASTEL[bam(slug) % NEN_PASTEL.length];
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
  const bia = a.loai === "dia-danh";
  const [w, h] = bia ? [1600, 900] : [800, 1000];
  // Ảnh Quy cách (tên có "–") đổi nền nhẹ để phân biệt với ảnh chính của cùng Đặc sản.
  const nen = nenCho(a.ten.includes("–") ? `${a.slug}#${a.ten}` : a.slug);
  return svg(w, h, a.ten, [
    `<rect width="${w}" height="${h}" fill="${nen}"/>`,
    `<text x="${w / 2}" y="${h / 2}" font-size="${bia ? 300 : 260}" text-anchor="middle" dominant-baseline="central">${escapeXml(a.emoji)}</text>`,
  ]);
}

/** Ảnh nhãn: một tấm nhãn giả lập (emoji + các dòng kẻ thay cho chữ) trên nền nhạt. */
function veAnhNhan(a: AnhCanSinh): string {
  const [w, h] = [800, 1000];
  const the = { x: 170, y: 180, w: 460, h: 640 };
  const cx = w / 2;
  const dongGiaLap = [0, 1, 2, 3, 4, 5, 6].map((i) => {
    const dai = [300, 360, 340, 380, 260, 340, 220][i];
    return `<rect x="${cx - 180}" y="${470 + i * 42}" width="${dai}" height="14" rx="7" fill="${MAU.navy}" fill-opacity="${i === 0 ? 0.35 : 0.14}"/>`;
  });
  return svg(w, h, `Nhãn sản phẩm ${a.ten}`, [
    `<rect width="${w}" height="${h}" fill="${tron(nenCho(a.slug), MAU.cream, 0.4)}"/>`,
    `<rect x="${the.x + 8}" y="${the.y + 10}" width="${the.w}" height="${the.h}" rx="16" fill="${MAU.navy}" fill-opacity="0.08"/>`,
    `<rect x="${the.x}" y="${the.y}" width="${the.w}" height="${the.h}" rx="16" fill="${MAU.cream}" stroke="${MAU.bronze}" stroke-opacity="0.5" stroke-width="2"/>`,
    `<text x="${cx}" y="${the.y + 150}" font-size="130" text-anchor="middle" dominant-baseline="central">${escapeXml(a.emoji)}</text>`,
    ...dongGiaLap,
  ]);
}

// ── Thu thập ảnh từ dữ liệu ─────────────────────────────────────────

function thuThap(): AnhCanSinh[] {
  const theoUrl = new Map<string, AnhCanSinh>();
  const them = (url: string, ten: string, emoji: string) => {
    if (url.endsWith(".webp")) return; // ảnh thật do scripts/anh-that.ts dựng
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
