import { describe, expect, it } from "vitest";
import { chuanHoaFacebook, chuanHoaZalo } from "./lien-he-ngoai";

describe("chuanHoaZalo", () => {
  it("SĐT (mọi cách viết) thành zalo.me/<SĐT>; link zalo.me giữ đường dẫn, ép https", () => {
    expect(chuanHoaZalo("0912 345 678")).toBe("https://zalo.me/0912345678");
    expect(chuanHoaZalo("+84912345678")).toBe("https://zalo.me/0912345678");
    expect(chuanHoaZalo("zalo.me/4321987654321")).toBe("https://zalo.me/4321987654321");
    expect(chuanHoaZalo("http://ZALO.me/0912345678/")).toBe("https://zalo.me/0912345678");
    expect(chuanHoaZalo("   ")).toBe("");
  });

  it("từ chối tên miền khác, link không có đường dẫn, giao thức lạ, SĐT bàn", () => {
    for (const sai of ["https://zalo.me.evil.example/1", "https://evil.example/zalo.me", "zalo.me", "javascript:alert(1)", "0281234567", "abc"]) {
      expect(chuanHoaZalo(sai), sai).toBeNull();
    }
  });
});

describe("chuanHoaFacebook", () => {
  it("nhận fanpage và Messenger, ép https, bỏ / cuối và tham số theo dõi; giữ id của profile.php", () => {
    expect(chuanHoaFacebook("facebook.com/dacsan.quenha/")).toBe("https://facebook.com/dacsan.quenha");
    expect(chuanHoaFacebook("https://www.facebook.com/dacsan?fbclid=abc")).toBe("https://www.facebook.com/dacsan");
    expect(chuanHoaFacebook("http://m.me/dacsan")).toBe("https://m.me/dacsan");
    expect(chuanHoaFacebook("https://www.facebook.com/profile.php?id=1000123&ref=x")).toBe("https://www.facebook.com/profile.php?id=1000123");
    expect(chuanHoaFacebook("")).toBe("");
  });

  it("từ chối tên miền khác, link không có đường dẫn, giao thức lạ", () => {
    for (const sai of ["https://facebook.com.evil.example/a", "https://evil.example/facebook.com", "facebook.com", "javascript:alert(1)", "dacsan"]) {
      expect(chuanHoaFacebook(sai), sai).toBeNull();
    }
  });
});
