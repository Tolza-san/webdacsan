import "server-only";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

/**
 * Ảnh sinh bằng `next/og` theo thương hiệu (mục 14): favicon chữ "Đ" màu vàng đồng trên ô đỏ sơn mài,
 * ảnh OG mặc định và thẻ OG cho Đặc sản/Hộp quà.
 *
 * Font: Playfair Display 700 và Be Vietnam Pro 400/600 (giấy phép SIL OFL 1.1), file .woff lấy từ
 * gói npm @fontsource/playfair-display và @fontsource/be-vietnam-pro 5.3.0, để trong
 * `src/assets/fonts` (kèm file giấy phép) nên build không cần mạng. Mỗi font có 2 tập con:
 * latin và vietnamese, đăng ký thành hai họ font riêng ("… VI") và khai báo fontFamily dạng danh sách
 * dự phòng: nếu cùng tên, Satori lấy font sans mặc định cho chữ thiếu trong tập con đầu (đã thử).
 */

export const MAU = {
  navy: "#14213d",
  sonMai: "#5c1a1b",
  gold: "#d4a84b",
  bronze: "#b0893a",
  cream: "#fffdf8",
  creamDeep: "#f6efe1",
} as const;

export const KICH_THUOC_OG = { width: 1200, height: 630 };

type Font = { name: string; data: Buffer; weight: 400 | 600 | 700; style: "normal" };

const SERIF = '"Playfair Display", "Playfair Display VI"';
const SANS = '"Be Vietnam Pro", "Be Vietnam Pro VI"';

const docFont = (ten: string) => readFile(join(process.cwd(), "src/assets/fonts", ten));

// Font không phụ thuộc request: đọc một lần lúc nạp module (await ở cấp module, theo tài liệu
// ImageResponse). Nếu đọc trong lúc render, Cache Components coi việc đọc file là IO chưa cache và
// không prerender route ảnh lúc build.
const FONT_OG: Font[] = await Promise.all(
  (
    [
      ["Playfair Display", 700, "playfair-display-latin-700-normal.woff"],
      ["Playfair Display VI", 700, "playfair-display-vietnamese-700-normal.woff"],
      ["Be Vietnam Pro", 400, "be-vietnam-pro-latin-400-normal.woff"],
      ["Be Vietnam Pro VI", 400, "be-vietnam-pro-vietnamese-400-normal.woff"],
      ["Be Vietnam Pro", 600, "be-vietnam-pro-latin-600-normal.woff"],
      ["Be Vietnam Pro VI", 600, "be-vietnam-pro-vietnamese-600-normal.woff"],
    ] as const
  ).map(async ([name, weight, tep]) => ({ name, weight, style: "normal" as const, data: await docFont(tep) })),
);

/** Favicon / apple-icon: chữ "Đ" (cố định theo đặc tả) màu vàng đồng trên ô đỏ sơn mài. */
export async function veIconChuD(canh: number): Promise<ImageResponse> {
  const fonts = FONT_OG.filter((f) => f.name.startsWith("Playfair"));
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: MAU.sonMai,
          color: MAU.gold,
          fontFamily: SERIF,
          fontWeight: 700,
          fontSize: Math.round(canh * 0.78),
          lineHeight: 1,
        }}
      >
        Đ
      </div>
    ),
    { width: canh, height: canh, fonts },
  );
}

export type NoiDungTheOg = {
  tenCuaHang: string;
  /** Dòng nhỏ viết hoa phía trên tiêu đề, ví dụ "Sóc Trăng · Miền Nam" hoặc "Hộp quà". */
  nhan?: string;
  tieuDe: string;
  /** Dòng dưới tiêu đề: khẩu hiệu hoặc giá. */
  phuDe?: string;
};

/** Thẻ OG 1200×630: nền đỏ sơn mài, khung viền đồng, tiêu đề Playfair màu kem. */
export async function veTheOg({ tenCuaHang, nhan, tieuDe, phuDe }: NoiDungTheOg): Promise<ImageResponse> {
  const fonts = FONT_OG;
  const coChu = tieuDe.length > 40 ? 64 : tieuDe.length > 24 ? 80 : 96;
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          padding: 40,
          background: MAU.sonMai,
          fontFamily: SANS,
        }}
      >
        <div
          style={{
            flex: 1,
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            padding: "56px 64px",
            border: `2px solid ${MAU.bronze}`,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
            <div
              style={{
                width: 56,
                height: 56,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                border: `2px solid ${MAU.bronze}`,
                color: MAU.bronze,
                fontFamily: SERIF,
                fontWeight: 700,
                fontSize: 40,
              }}
            >
              Đ
            </div>
            <div style={{ display: "flex", color: MAU.creamDeep, fontFamily: SERIF, fontWeight: 700, fontSize: 32 }}>
              {tenCuaHang}
            </div>
          </div>

          <div style={{ display: "flex", flexDirection: "column" }}>
            {nhan && (
              <div
                style={{
                  display: "flex",
                  color: MAU.gold,
                  fontWeight: 600,
                  fontSize: 26,
                  letterSpacing: 4,
                  textTransform: "uppercase",
                }}
              >
                {nhan}
              </div>
            )}
            <div
              style={{
                display: "flex",
                marginTop: 16,
                color: MAU.cream,
                fontFamily: SERIF,
                fontWeight: 700,
                fontSize: coChu,
                lineHeight: 1.15,
              }}
            >
              {tieuDe}
            </div>
            {phuDe && (
              <div style={{ display: "flex", marginTop: 24, color: MAU.gold, fontWeight: 400, fontSize: 36 }}>{phuDe}</div>
            )}
          </div>
        </div>
      </div>
    ),
    { ...KICH_THUOC_OG, fonts },
  );
}
