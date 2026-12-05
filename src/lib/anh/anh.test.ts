import { describe, expect, it } from "vitest";
import { kiemTraTepAnh, KICH_THUOC_TOI_DA } from "./kiem-tra";
import { taoAlt, tinhKhungCat } from "./khung-cat";

describe("tinhKhungCat", () => {
  it("ảnh ngang cắt giữa về 4:5, không phóng to", () => {
    expect(tinhKhungCat(1000, 800, 4 / 5, 2000)).toEqual({ sx: 180, sy: 0, sw: 640, sh: 800, dw: 640, dh: 800 });
  });

  it("ảnh dọc cao cắt giữa về 16:9", () => {
    expect(tinhKhungCat(900, 1600, 16 / 9, 2000)).toEqual({ sx: 0, sy: 547, sw: 900, sh: 506, dw: 900, dh: 506 });
  });

  it("thu nhỏ để cạnh dài ≤ giới hạn", () => {
    const k = tinhKhungCat(6000, 4000, 16 / 9, 2000);
    expect(Math.max(k.dw, k.dh)).toBe(2000);
    expect(k.dh).toBe(1125);
    expect(k).toMatchObject({ sx: 0, sw: 6000, sh: 3375, sy: 313 });
  });

  it("4:5 từ ảnh lớn: cạnh dài (cao) là 2000", () => {
    expect(tinhKhungCat(4000, 6000, 4 / 5, 2000)).toMatchObject({ dw: 1600, dh: 2000 });
  });
});

describe("taoAlt", () => {
  it("ảnh đầu là tên, ảnh sau thêm số thứ tự", () => {
    expect(taoAlt("Bánh pía", 0)).toBe("Bánh pía");
    expect(taoAlt("Bánh pía", 2)).toBe("Bánh pía – ảnh 3");
    expect(taoAlt("  ", 0)).toBe("Ảnh sản phẩm");
  });
});

describe("kiemTraTepAnh", () => {
  const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0]);
  const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
  const webp = new Uint8Array([0x52, 0x49, 0x46, 0x46, 1, 2, 3, 4, 0x57, 0x45, 0x42, 0x50]);

  it("nhận JPEG, PNG, WebP khi nội dung khớp loại khai báo", () => {
    expect(kiemTraTepAnh("image/jpeg", jpeg.length, jpeg)).toEqual({ ok: true, duoi: "jpg" });
    expect(kiemTraTepAnh("image/png", png.length, png)).toEqual({ ok: true, duoi: "png" });
    expect(kiemTraTepAnh("image/webp", webp.length, webp)).toEqual({ ok: true, duoi: "webp" });
  });

  it("từ chối loại khác, nội dung không khớp, tệp rỗng hoặc quá lớn", () => {
    expect(kiemTraTepAnh("image/svg+xml", 10, jpeg)).toMatchObject({ ok: false });
    expect(kiemTraTepAnh("image/png", jpeg.length, jpeg)).toMatchObject({ ok: false });
    expect(kiemTraTepAnh("image/jpeg", 0, new Uint8Array())).toMatchObject({ ok: false });
    expect(kiemTraTepAnh("image/jpeg", KICH_THUOC_TOI_DA + 1, jpeg)).toMatchObject({ ok: false });
  });
});
