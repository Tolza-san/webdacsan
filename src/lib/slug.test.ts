import { describe, expect, it } from "vitest";
import { boDau, laSlug, taoSlug } from "./slug";

describe("taoSlug", () => {
  it("bỏ dấu tiếng Việt, kể cả đ/Đ, và nối bằng gạch ngang", () => {
    expect(taoSlug("Bánh pía Sóc Trăng")).toBe("banh-pia-soc-trang");
    expect(taoSlug("Đặc sản Đà Lạt")).toBe("dac-san-da-lat");
    expect(taoSlug("Mứt gừng – Huế")).toBe("mut-gung-hue");
    expect(taoSlug("Trà Thái Nguyên ỨỰỮ")).toBe("tra-thai-nguyen-uuu");
  });

  it("bỏ ký tự lạ, gộp gạch ngang, cắt gạch ngang hai đầu", () => {
    expect(taoSlug("  Hũ 500g (loại 1)!!  ")).toBe("hu-500g-loai-1");
    expect(taoSlug("--a---b--")).toBe("a-b");
    expect(taoSlug("!!!")).toBe("");
  });

  it("kết quả luôn là slug hợp lệ (hoặc rỗng)", () => {
    for (const ten of ["Cà phê Buôn Ma Thuột", "Nước mắm Phú Quốc 40°N", "Ổi   Đông Dư"]) {
      expect(laSlug(taoSlug(ten))).toBe(true);
    }
  });

  it("giới hạn độ dài, không kết thúc bằng gạch ngang", () => {
    const s = taoSlug("a ".repeat(100));
    expect(s.length).toBeLessThanOrEqual(80);
    expect(s.endsWith("-")).toBe(false);
  });
});

describe("laSlug", () => {
  it("chỉ chữ thường không dấu, số và gạch ngang đơn", () => {
    expect(laSlug("banh-pia")).toBe(true);
    expect(laSlug("hop-4")).toBe(true);
    expect(laSlug("Banh-pia")).toBe(false);
    expect(laSlug("banh--pia")).toBe(false);
    expect(laSlug("-banh")).toBe(false);
    expect(laSlug("bánh")).toBe(false);
    expect(laSlug("")).toBe(false);
  });
});

describe("boDau", () => {
  it("dùng để tìm kiếm không phân biệt dấu", () => {
    expect(boDau("Mè Xửng Đỏ")).toBe("me xung do");
  });
});
