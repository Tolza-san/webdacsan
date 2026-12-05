import { catMoTa } from ".";

/**
 * Dữ liệu có cấu trúc JSON-LD (mục 13 của đặc tả). Hàm thuần: nhận URL gốc của web (`goc`,
 * từ APP_URL) và dữ liệu đã dựng sẵn, trả object schema.org. Không có đánh giá sao.
 */

type JsonLd = Record<string, unknown>;

const NGU_CANH = "https://schema.org";
const CON_HANG = "https://schema.org/InStock";
const HET_HANG = "https://schema.org/OutOfStock";

/** URL tuyệt đối; URL đã tuyệt đối (ảnh trên Vercel Blob) giữ nguyên. */
export const tuyetDoi = (goc: string, duongDan: string) => new URL(duongDan, goc).toString();

/** Ảnh mạng xã hội đọc được (Facebook, Zalo… không nhận SVG). */
export function laAnhRaster(url: string): boolean {
  return /\.(jpe?g|png|webp)$/i.test(url.split(/[?#]/)[0]);
}

const danhSachAnh = (goc: string, anh: { url: string }[]) => {
  const urls = anh.filter((a) => a.url).map((a) => tuyetDoi(goc, a.url));
  return urls.length > 0 ? { image: urls } : {};
};

const nguoiBan = (tenCuaHang: string) => ({ "@type": "Organization", name: tenCuaHang });

export type DacSanJsonLd = {
  slug: string;
  ten: string;
  cauChuyen: string;
  /** false = Ẩn ("Tạm ngừng bán"). */
  dangBan: boolean;
  anh: { url: string; alt: string }[];
  /** Chỉ các Quy cách Đang bán. */
  quyCach: { slug: string; ten: string; giaBan: number; tonKho: number }[];
};

/**
 * Đặc sản: `Product` + `Offer` (1 Quy cách) hoặc `AggregateOffer` (nhiều Quy cách).
 * Đặc sản Ẩn không có `offers`: trang không hiện giá cũng không có nút mua, nên khai báo
 * một lời chào bán (kể cả `Discontinued`) là nói khác nội dung trang; trang đã `noindex`.
 */
export function jsonLdDacSan({ goc, tenCuaHang, dacSan }: { goc: string; tenCuaHang: string; dacSan: DacSanJsonLd }): JsonLd {
  const url = tuyetDoi(goc, `/dac-san/${dacSan.slug}`);
  const offers = dacSan.quyCach.map((q) => ({
    "@type": "Offer",
    sku: `${dacSan.slug}-${q.slug}`,
    name: q.ten,
    price: q.giaBan,
    priceCurrency: "VND",
    availability: q.tonKho > 0 ? CON_HANG : HET_HANG,
    url: `${url}?quy-cach=${encodeURIComponent(q.slug)}`,
    seller: nguoiBan(tenCuaHang),
  }));
  const gia = dacSan.quyCach.map((q) => q.giaBan);

  return {
    "@context": NGU_CANH,
    "@type": "Product",
    name: dacSan.ten,
    description: catMoTa(dacSan.cauChuyen),
    url,
    ...danhSachAnh(goc, dacSan.anh),
    brand: { "@type": "Brand", name: tenCuaHang },
    countryOfOrigin: "VN",
    ...(!dacSan.dangBan || offers.length === 0
      ? {}
      : offers.length === 1
        ? { offers: offers[0] }
        : {
            offers: {
              "@type": "AggregateOffer",
              priceCurrency: "VND",
              lowPrice: Math.min(...gia),
              highPrice: Math.max(...gia),
              offerCount: offers.length,
              offers,
            },
          }),
  };
}

export type HopQuaJsonLd = {
  slug: string;
  ten: string;
  moTa: string;
  anh: { url: string; alt: string };
  gia: number;
  soHopConBan: number;
  dangBan: boolean;
};

/** Hộp quà: `Product` + `Offer`; còn hàng khi còn bán được ít nhất 1 hộp. Hộp Ẩn không có `offers`. */
export function jsonLdHopQua({ goc, tenCuaHang, hop }: { goc: string; tenCuaHang: string; hop: HopQuaJsonLd }): JsonLd {
  const url = tuyetDoi(goc, `/hop-qua/${hop.slug}`);
  return {
    "@context": NGU_CANH,
    "@type": "Product",
    name: hop.ten,
    description: catMoTa(hop.moTa),
    url,
    ...danhSachAnh(goc, [hop.anh]),
    brand: { "@type": "Brand", name: tenCuaHang },
    ...(hop.dangBan
      ? {
          offers: {
            "@type": "Offer",
            price: hop.gia,
            priceCurrency: "VND",
            availability: hop.soHopConBan > 0 ? CON_HANG : HET_HANG,
            url,
            seller: nguoiBan(tenCuaHang),
          },
        }
      : {}),
  };
}

export type MucBreadcrumb = { ten: string; duongDan: string };

/** BreadcrumbList bắt đầu từ Trang chủ; `muc` là các cấp sau Trang chủ, cấp cuối là trang hiện tại. */
export function jsonLdBreadcrumb(goc: string, muc: MucBreadcrumb[]): JsonLd {
  return {
    "@context": NGU_CANH,
    "@type": "BreadcrumbList",
    itemListElement: [{ ten: "Trang chủ", duongDan: "/" }, ...muc].map((m, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: m.ten,
      item: tuyetDoi(goc, m.duongDan),
    })),
  };
}

export function jsonLdToChuc({
  goc,
  tenCuaHang,
  logo,
  email,
  sdt,
}: {
  goc: string;
  tenCuaHang: string;
  logo: string;
  email: string;
  sdt: string;
}): JsonLd {
  return {
    "@context": NGU_CANH,
    "@type": "Organization",
    name: tenCuaHang,
    url: tuyetDoi(goc, "/"),
    logo: tuyetDoi(goc, logo),
    ...(email ? { email } : {}),
    ...(sdt ? { telephone: sdt } : {}),
  };
}

export function jsonLdWebSite({ goc, tenCuaHang, khauHieu }: { goc: string; tenCuaHang: string; khauHieu: string }): JsonLd {
  return {
    "@context": NGU_CANH,
    "@type": "WebSite",
    name: tenCuaHang,
    url: tuyetDoi(goc, "/"),
    description: khauHieu,
    inLanguage: "vi",
  };
}

/** Chuỗi JSON để nhúng vào `<script type="application/ld+json">`: thay `<` bằng `<` (theo hướng dẫn JSON-LD của Next). */
export function chuoiJsonLd(data: JsonLd | JsonLd[]): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
