import { describe, expect, it } from "vitest";
import { truongConThieu, type DacSanCanKiemTra } from "./kiem-tra-dac-san";

const du: DacSanCanKiemTra = {
  cauChuyen: "Câu chuyện",
  nhan: {
    tenHangHoa: "Bánh pía",
    thanhPhan: "Bột mì, đậu xanh",
    xuatXu: "Việt Nam",
    donViChiuTrachNhiem: "Cơ sở A",
    diaChiDonVi: "Sóc Trăng",
    hanSuDung: "3 tháng kể từ ngày sản xuất",
    huongDanSuDung: "Dùng ngay",
    huongDanBaoQuan: "Nơi khô ráo",
  },
  anh: [{ url: "/uploads/a.webp", alt: "Bánh pía" }],
  quyCach: [
    { ten: "Hộp 4 cái", slug: "hop-4", khoiLuongTinh: "400g", giaBan: 80_000, canNangGram: 450, tonKho: 0, trangThai: "dang_ban" },
  ],
};

describe("truongConThieu", () => {
  it("đủ thông tin thì không thiếu gì", () => {
    expect(truongConThieu(du)).toEqual([]);
  });

  it("liệt kê từng trường nhãn bắt buộc còn trống (khoảng trắng coi như trống)", () => {
    const thieu = truongConThieu({
      ...du,
      nhan: { ...du.nhan, thanhPhan: "  ", hanSuDung: "", diaChiDonVi: undefined },
    });
    expect(thieu).toEqual(["Nhãn: thành phần", "Nhãn: địa chỉ đơn vị chịu trách nhiệm", "Nhãn: hạn sử dụng"]);
  });

  it("trường nhãn tùy chọn không bắt buộc", () => {
    expect(truongConThieu({ ...du, nhan: { ...du.nhan, canhBao: "" } })).toEqual([]);
  });

  it("thiếu câu chuyện và ảnh", () => {
    expect(truongConThieu({ ...du, cauChuyen: "", anh: [] })).toEqual(["Câu chuyện", "Ít nhất 1 ảnh"]);
  });

  it("cần ít nhất 1 Quy cách đang bán đủ trường bắt buộc", () => {
    const can = "Ít nhất 1 Quy cách đang bán đủ tên, slug, khối lượng tịnh, giá bán, cân nặng, tồn kho";
    expect(truongConThieu({ ...du, quyCach: [] })).toEqual([can]);
    expect(truongConThieu({ ...du, quyCach: [{ ...du.quyCach[0], trangThai: "an" }] })).toEqual([can]);
    expect(truongConThieu({ ...du, quyCach: [{ ...du.quyCach[0], khoiLuongTinh: "" }] })).toEqual([can]);
    expect(truongConThieu({ ...du, quyCach: [{ ...du.quyCach[0], giaBan: Number.NaN }] })).toEqual([can]);
    expect(truongConThieu({ ...du, quyCach: [{ ...du.quyCach[0], tonKho: -1 }] })).toEqual([can]);
    // một Quy cách đủ là được, dù Quy cách khác còn thiếu
    expect(truongConThieu({ ...du, quyCach: [{ ...du.quyCach[0], ten: "" }, du.quyCach[0]] })).toEqual([]);
  });
});
