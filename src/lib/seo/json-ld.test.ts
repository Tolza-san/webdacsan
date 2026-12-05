import { describe, expect, it } from "vitest";
import {
  chuoiJsonLd,
  jsonLdBreadcrumb,
  jsonLdDacSan,
  jsonLdHopQua,
  jsonLdToChuc,
  jsonLdWebSite,
  laAnhRaster,
  type DacSanJsonLd,
  type HopQuaJsonLd,
} from "./json-ld";

const GOC = "https://dacsan.example";
const CUA_HANG = "Đặc Sản Quê Nhà";

const qc = (slug: string, giaBan: number, tonKho: number) => ({ slug, ten: slug, giaBan, tonKho });

const dacSan = (sua: Partial<DacSanJsonLd> = {}): DacSanJsonLd => ({
  slug: "pia",
  ten: "Bánh pía",
  cauChuyen: "**Bánh pía** Sóc Trăng   thơm ngon.",
  dangBan: true,
  anh: [
    { url: "/anh-mau/dac-san/pia.svg", alt: "Bánh pía" },
    { url: "https://x.public.blob.vercel-storage.com/pia.webp", alt: "Ảnh thật" },
  ],
  quyCach: [qc("hop-8", 150_000, 20)],
  ...sua,
});

const hop = (sua: Partial<HopQuaJsonLd> = {}): HopQuaJsonLd => ({
  slug: "tet-ba-mien",
  ten: "Hộp Tết ba miền",
  moTa: "Gom ba món.",
  anh: { url: "/anh-mau/hop-qua/tet.svg", alt: "Hộp" },
  gia: 300_000,
  soHopConBan: 4,
  dangBan: true,
  ...sua,
});

describe("jsonLdDacSan", () => {
  it("là Product với mô tả đã cắt, ảnh tuyệt đối, brand và nước xuất xứ", () => {
    const ld = jsonLdDacSan({ goc: GOC, tenCuaHang: CUA_HANG, dacSan: dacSan() });
    expect(ld).toMatchObject({
      "@context": "https://schema.org",
      "@type": "Product",
      name: "Bánh pía",
      description: "Bánh pía Sóc Trăng thơm ngon.",
      url: `${GOC}/dac-san/pia`,
      image: [`${GOC}/anh-mau/dac-san/pia.svg`, "https://x.public.blob.vercel-storage.com/pia.webp"],
      brand: { "@type": "Brand", name: CUA_HANG },
      countryOfOrigin: "VN",
    });
    expect(ld).not.toHaveProperty("aggregateRating");
    expect(ld).not.toHaveProperty("review");
  });

  it("một Quy cách → Offer có sku, giá VND, còn hàng và url có ?quy-cach=", () => {
    const ld = jsonLdDacSan({ goc: GOC, tenCuaHang: CUA_HANG, dacSan: dacSan() });
    expect(ld.offers).toEqual({
      "@type": "Offer",
      sku: "pia-hop-8",
      name: "hop-8",
      price: 150_000,
      priceCurrency: "VND",
      availability: "https://schema.org/InStock",
      url: `${GOC}/dac-san/pia?quy-cach=hop-8`,
      seller: { "@type": "Organization", name: CUA_HANG },
    });
  });

  it("Quy cách hết hàng → OutOfStock", () => {
    const ld = jsonLdDacSan({ goc: GOC, tenCuaHang: CUA_HANG, dacSan: dacSan({ quyCach: [qc("hop-4", 80_000, 0)] }) });
    expect(ld.offers).toMatchObject({ "@type": "Offer", availability: "https://schema.org/OutOfStock" });
  });

  it("nhiều Quy cách → AggregateOffer với giá thấp/cao nhất và từng Offer", () => {
    const ld = jsonLdDacSan({
      goc: GOC,
      tenCuaHang: CUA_HANG,
      dacSan: dacSan({ quyCach: [qc("hop-8", 150_000, 20), qc("hop-4", 80_000, 0)] }),
    });
    expect(ld.offers).toMatchObject({
      "@type": "AggregateOffer",
      priceCurrency: "VND",
      lowPrice: 80_000,
      highPrice: 150_000,
      offerCount: 2,
    });
    const offers = (ld.offers as { offers: { sku: string; availability: string }[] }).offers;
    expect(offers.map((o) => [o.sku, o.availability])).toEqual([
      ["pia-hop-8", "https://schema.org/InStock"],
      ["pia-hop-4", "https://schema.org/OutOfStock"],
    ]);
  });

  it("Đặc sản Ẩn (Tạm ngừng bán) → không có offers", () => {
    const ld = jsonLdDacSan({ goc: GOC, tenCuaHang: CUA_HANG, dacSan: dacSan({ dangBan: false }) });
    expect(ld).not.toHaveProperty("offers");
  });

  it("bỏ ảnh rỗng", () => {
    const ld = jsonLdDacSan({ goc: GOC, tenCuaHang: CUA_HANG, dacSan: dacSan({ anh: [] }) });
    expect(ld).not.toHaveProperty("image");
  });
});

describe("jsonLdHopQua", () => {
  it("là Product + Offer, còn hàng theo số hộp còn bán được", () => {
    const ld = jsonLdHopQua({ goc: GOC, tenCuaHang: CUA_HANG, hop: hop() });
    expect(ld).toMatchObject({
      "@type": "Product",
      name: "Hộp Tết ba miền",
      description: "Gom ba món.",
      url: `${GOC}/hop-qua/tet-ba-mien`,
      image: [`${GOC}/anh-mau/hop-qua/tet.svg`],
      offers: {
        "@type": "Offer",
        price: 300_000,
        priceCurrency: "VND",
        availability: "https://schema.org/InStock",
        url: `${GOC}/hop-qua/tet-ba-mien`,
      },
    });
  });

  it("không còn hộp nào bán được → OutOfStock; hộp Ẩn → không có offers", () => {
    expect(jsonLdHopQua({ goc: GOC, tenCuaHang: CUA_HANG, hop: hop({ soHopConBan: 0 }) }).offers).toMatchObject({
      availability: "https://schema.org/OutOfStock",
    });
    expect(jsonLdHopQua({ goc: GOC, tenCuaHang: CUA_HANG, hop: hop({ dangBan: false }) })).not.toHaveProperty("offers");
  });
});

describe("jsonLdBreadcrumb", () => {
  it("đánh số từ 1, URL tuyệt đối, bắt đầu từ Trang chủ", () => {
    expect(jsonLdBreadcrumb(GOC, [{ ten: "Hộp quà", duongDan: "/hop-qua" }])).toEqual({
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Trang chủ", item: `${GOC}/` },
        { "@type": "ListItem", position: 2, name: "Hộp quà", item: `${GOC}/hop-qua` },
      ],
    });
  });
});

describe("jsonLdToChuc và jsonLdWebSite", () => {
  it("Organization có logo tuyệt đối; email/SĐT chỉ khi có", () => {
    const co = jsonLdToChuc({ goc: GOC, tenCuaHang: CUA_HANG, logo: "/apple-icon", email: "a@b.vn", sdt: "0901234567" });
    expect(co).toMatchObject({
      "@type": "Organization",
      name: CUA_HANG,
      url: `${GOC}/`,
      logo: `${GOC}/apple-icon`,
      email: "a@b.vn",
      telephone: "0901234567",
    });
    const trong = jsonLdToChuc({ goc: GOC, tenCuaHang: CUA_HANG, logo: "/apple-icon", email: "", sdt: "" });
    expect(trong).not.toHaveProperty("email");
    expect(trong).not.toHaveProperty("telephone");
  });

  it("WebSite có tên, url và ngôn ngữ", () => {
    expect(jsonLdWebSite({ goc: GOC, tenCuaHang: CUA_HANG, khauHieu: "Quà quê" })).toMatchObject({
      "@type": "WebSite",
      name: CUA_HANG,
      url: `${GOC}/`,
      description: "Quà quê",
      inLanguage: "vi",
    });
  });
});

describe("chuoiJsonLd", () => {
  it("thay mọi dấu < bằng \\u003c để không đóng được thẻ script", () => {
    const s = chuoiJsonLd({ name: "</script><script>alert(1)</script>" });
    expect(s).not.toContain("<");
    expect(s).toContain("\\u003c/script>");
    expect(JSON.parse(s)).toEqual({ name: "</script><script>alert(1)</script>" });
  });
});

describe("laAnhRaster", () => {
  it("nhận jpg/jpeg/png/webp (kể cả có query), không nhận svg hoặc rỗng", () => {
    expect(laAnhRaster("https://x.public.blob.vercel-storage.com/a.webp")).toBe(true);
    expect(laAnhRaster("/uploads/a.JPG?v=2")).toBe(true);
    expect(laAnhRaster("/uploads/a.jpeg")).toBe(true);
    expect(laAnhRaster("/uploads/a.png")).toBe(true);
    expect(laAnhRaster("/anh-mau/a.svg")).toBe(false);
    expect(laAnhRaster("")).toBe(false);
  });
});
