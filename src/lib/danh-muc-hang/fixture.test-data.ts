import type { DacSanMau, DuLieuMau, NhanMau } from "@/db/seed/kieu";

/**
 * Dữ liệu nhỏ, cố định, chỉ dùng cho test của danh mục hàng (độc lập với dữ liệu mẫu của seed).
 *
 * - Danh mục "banh-keo": pia (2 Quy cách, 1 hết hàng), me-xung (giá gốc), keo-dua.
 * - Danh mục "tra": tra-thai (chỉ còn 3).
 * - Danh mục "mam" (chỉ có món Ẩn): khong hien ra ngoài.
 * - Địa danh "soc-trang": pia; "hue": me-xung; "ben-tre": keo-dua; "thai-nguyen": tra-thai;
 *   "phu-quoc": chỉ có nuoc-mam đang Ẩn → không hiện ra ngoài.
 * - Hộp quà: "tet-ba-mien" (Nổi bật), "hop-an" (Ẩn).
 */

const nhan = (ten: string): NhanMau => ({
  tenHangHoa: ten,
  thanhPhan: "Thành phần mẫu",
  xuatXu: "Việt Nam",
  donViChiuTrachNhiem: "Cơ sở mẫu",
  diaChiDonVi: "Địa chỉ mẫu",
  hanSuDung: "6 tháng kể từ ngày sản xuất",
  huongDanSuDung: "Dùng ngay",
  huongDanBaoQuan: "Nơi khô ráo",
});

const ds = (
  slug: string,
  ten: string,
  diaDanh: string,
  danhMuc: string,
  quyCach: DacSanMau["quyCach"],
  sua: Partial<DacSanMau> = {},
): DacSanMau => ({
  slug,
  ten,
  diaDanh,
  danhMuc,
  cauChuyen: `Câu chuyện của ${ten}.`,
  trangThai: "dang_ban",
  thuTu: 0,
  nhan: nhan(ten),
  anh: [
    { url: `/anh/${slug}.svg`, alt: ten },
    { url: `/anh/${slug}-nhan.svg`, alt: `Nhãn ${ten}` },
  ],
  quyCach,
  ...sua,
});

export const DU_LIEU_TEST: DuLieuMau = {
  danhMuc: [
    { slug: "tra", ten: "Trà", thuTu: 2 },
    { slug: "banh-keo", ten: "Bánh kẹo", thuTu: 1 },
    { slug: "mam", ten: "Mắm", thuTu: 3 },
  ],
  diaDanh: [
    { slug: "soc-trang", ten: "Sóc Trăng", mien: "nam", moTaNgan: "Xứ bánh pía", gioiThieu: "Giới thiệu Sóc Trăng", anhBia: "/anh/soc-trang.svg", thuTu: 3 },
    { slug: "hue", ten: "Huế", mien: "trung", moTaNgan: "Cố đô", gioiThieu: "Giới thiệu Huế", anhBia: "/anh/hue.svg", thuTu: 2 },
    { slug: "ben-tre", ten: "Bến Tre", mien: "nam", moTaNgan: "Xứ dừa", gioiThieu: "Giới thiệu Bến Tre", anhBia: "/anh/ben-tre.svg", thuTu: 4 },
    { slug: "thai-nguyen", ten: "Thái Nguyên", mien: "bac", moTaNgan: "Đệ nhất danh trà", gioiThieu: "Giới thiệu Thái Nguyên", anhBia: "/anh/thai-nguyen.svg", thuTu: 1 },
    { slug: "phu-quoc", ten: "Phú Quốc", mien: "nam", moTaNgan: "Đảo ngọc", gioiThieu: "Giới thiệu Phú Quốc", anhBia: "/anh/phu-quoc.svg", thuTu: 5 },
  ],
  dacSan: [
    ds("pia", "Bánh pía", "soc-trang", "banh-keo", [
      { slug: "hop-4", ten: "Hộp 4 cái", khoiLuongTinh: "400g", giaBan: 80_000, canNangGram: 450, tonKho: 0 },
      { slug: "hop-8", ten: "Hộp 8 cái", khoiLuongTinh: "800g", giaBan: 150_000, canNangGram: 880, tonKho: 20 },
    ], { thuTu: 2 }),
    ds("me-xung", "Mè xửng", "hue", "banh-keo", [
      { slug: "goi-250", ten: "Gói 250g", khoiLuongTinh: "250g", giaBan: 60_000, giaGoc: 70_000, canNangGram: 280, tonKho: 9 },
    ], { thuTu: 1 }),
    ds("keo-dua", "Kẹo dừa", "ben-tre", "banh-keo", [
      { slug: "goi-500", ten: "Gói 500g", khoiLuongTinh: "500g", giaBan: 45_000, canNangGram: 520, tonKho: 30 },
      { slug: "goi-an", ten: "Gói ẩn", khoiLuongTinh: "1kg", giaBan: 10_000, canNangGram: 1_050, tonKho: 30, trangThai: "an" },
    ], { thuTu: 1 }),
    ds("tra-thai", "Trà Thái Nguyên", "thai-nguyen", "tra", [
      { slug: "goi-200", ten: "Gói 200g", khoiLuongTinh: "200g", giaBan: 125_000, canNangGram: 250, tonKho: 3 },
    ]),
    ds("nuoc-mam", "Nước mắm", "phu-quoc", "mam", [
      { slug: "chai-500", ten: "Chai 500ml", khoiLuongTinh: "500ml", giaBan: 90_000, canNangGram: 800, tonKho: 10 },
    ], { trangThai: "an" }),
  ],
  hopQua: [
    {
      slug: "tet-ba-mien",
      ten: "Hộp Tết ba miền",
      moTa: "Ba món ba miền",
      phanTramGiam: 10,
      canNangVoGram: 200,
      trangThai: "dang_ban",
      noiBat: true,
      anh: [{ url: "/anh/tet-ba-mien.svg", alt: "Hộp Tết ba miền" }],
      thanhPhan: [
        { dacSan: "me-xung", quyCach: "goi-250", soLuong: 2 },
        { dacSan: "tra-thai", quyCach: "goi-200", soLuong: 1 },
      ],
    },
    {
      slug: "hop-an",
      ten: "Hộp đang ẩn",
      moTa: "Không bán",
      phanTramGiam: 10,
      canNangVoGram: 200,
      trangThai: "an",
      noiBat: false,
      anh: [{ url: "/anh/hop-an.svg", alt: "Hộp ẩn" }],
      thanhPhan: [{ dacSan: "pia", quyCach: "hop-8", soLuong: 1 }],
    },
  ],
};
