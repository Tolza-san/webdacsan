import { describe, expect, it } from "vitest";
import { dungBangChuyenHuong, timChuyenHuong } from "./slug-cu";

const hienHanh = {
  dac_san: new Map([[1, "banh-pia-soc-trang"]]),
  hop_qua: new Map([[7, "hop-tet"]]),
  danh_muc: new Map<number, string>(),
  dia_danh: new Map<number, string>(),
};

describe("dungBangChuyenHuong", () => {
  it("slug cũ trỏ tới slug hiện hành của đúng đối tượng", () => {
    const bang = dungBangChuyenHuong(
      [
        { loai: "dac_san", slugCu: "banh-pia", doiTuongId: 1 },
        { loai: "hop_qua", slugCu: "hop-qua-tet-2026", doiTuongId: 7 },
      ],
      hienHanh,
    );
    expect(timChuyenHuong(bang, "/dac-san/banh-pia")).toBe("/dac-san/banh-pia-soc-trang");
    expect(timChuyenHuong(bang, "/hop-qua/hop-qua-tet-2026/")).toBe("/hop-qua/hop-tet");
    expect(timChuyenHuong(bang, "/dac-san/khong-co")).toBeNull();
  });

  it("bỏ qua slug cũ của đối tượng đã xoá, và slug cũ nay lại đang được dùng (không chuyển vòng)", () => {
    const bang = dungBangChuyenHuong(
      [
        { loai: "dac_san", slugCu: "da-xoa", doiTuongId: 99 },
        { loai: "dac_san", slugCu: "banh-pia-soc-trang", doiTuongId: 1 },
      ],
      hienHanh,
    );
    expect(bang.size).toBe(0);
  });
});
