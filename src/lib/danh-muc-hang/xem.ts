import type { Mien } from "@/lib/dia-gioi";
import { chuoiTim, khopTuKhoa, tachTuKhoa, type MucGoiY } from "@/lib/tim-kiem";
import { canNangHop, giaHop, giaMuaLe, soHopConBan, type ThanhPhanHopQua } from "@/lib/tien/hop-qua";
import type { DacSanDay, DanhMucHang, HopQuaDay, QuyCachDay } from "./tai";

/**
 * Dữ liệu cho từng trang bán hàng, dựng thuần từ bản DanhMucHang (không truy cập DB).
 * Quy tắc hiển thị (mục 3.1, 11, 12 của đặc tả):
 * - Đặc sản hiện ra ngoài khi Đang bán và còn ít nhất 1 Quy cách Đang bán.
 * - Danh mục và Địa danh không có trạng thái Ẩn: tự không hiện khi không còn Đặc sản hiện.
 * - Đặc sản và Hộp quà bị Ẩn vẫn mở được bằng link trực tiếp ("Tạm ngừng bán").
 * - Trong một Danh mục: theo thuTu, rồi mới nhất trước.
 */

export const TEN_MIEN: Record<Mien, string> = { bac: "Miền Bắc", trung: "Miền Trung", nam: "Miền Nam" };

export type Anh = { url: string; alt: string };

export type NhanTonKho =
  | { loai: "con_hang"; chu: "Còn hàng" }
  | { loai: "sap_het"; chu: string }
  | { loai: "het_hang"; chu: "Hết hàng" };

export function nhanTonKho(tonKho: number, nguongSapHet: number): NhanTonKho {
  if (tonKho <= 0) return { loai: "het_hang", chu: "Hết hàng" };
  if (tonKho <= nguongSapHet) return { loai: "sap_het", chu: `Chỉ còn ${tonKho}` };
  return { loai: "con_hang", chu: "Còn hàng" };
}

// ---------------------------------------------------------------------------
// Đặc sản
// ---------------------------------------------------------------------------

const quyCachDangBan = (ds: DacSanDay) => ds.quyCach.filter((q) => q.trangThai === "dang_ban");
const laDacSanHien = (ds: DacSanDay) => ds.trangThai === "dang_ban" && quyCachDangBan(ds).length > 0;

/** thuTu tăng dần, cùng thuTu thì mới nhất trước. */
const theoThuTuRoiMoiNhat = (a: DacSanDay, b: DacSanDay) =>
  a.thuTu - b.thuTu || b.taoLuc.getTime() - a.taoLuc.getTime() || b.id - a.id;

const anhDaiDien = (anh: { url: string; alt: string }[], ten: string): Anh =>
  anh[0] ? { url: anh[0].url, alt: anh[0].alt } : { url: "", alt: ten };

export type TheDacSan = {
  slug: string;
  ten: string;
  diaDanhTen: string;
  anh: Anh;
  giaTu: number;
  nhieuQuyCach: boolean;
  hetHang: boolean;
};

function theDacSan(dm: DanhMucHang, ds: DacSanDay): TheDacSan {
  const qcs = quyCachDangBan(ds);
  return {
    slug: ds.slug,
    ten: ds.ten,
    diaDanhTen: dm.diaDanh.find((d) => d.id === ds.diaDanhId)?.ten ?? "",
    anh: anhDaiDien(ds.anh, ds.ten),
    giaTu: Math.min(...qcs.map((q) => q.giaBan)),
    nhieuQuyCach: qcs.length > 1,
    hetHang: qcs.every((q) => q.tonKho <= 0),
  };
}

const dacSanHien = (dm: DanhMucHang, loc: (ds: DacSanDay) => boolean = () => true) =>
  dm.dacSan.filter((ds) => laDacSanHien(ds) && loc(ds)).sort(theoThuTuRoiMoiNhat);

const danhMucHien = (dm: DanhMucHang) =>
  dm.danhMuc.filter((d) => dm.dacSan.some((ds) => ds.danhMucId === d.id && laDacSanHien(ds)));

const diaDanhHien = (dm: DanhMucHang) =>
  dm.diaDanh.filter((d) => dm.dacSan.some((ds) => ds.diaDanhId === d.id && laDacSanHien(ds)));

const tomTatDanhMuc = (d: DanhMucHang["danhMuc"][number]) => ({ slug: d.slug, ten: d.ten });

// ---------------------------------------------------------------------------
// Hộp quà
// ---------------------------------------------------------------------------

export type TheHopQua = {
  slug: string;
  ten: string;
  moTa: string;
  anh: Anh;
  gia: number;
  giaMuaLe: number;
  tietKiem: number;
  soHopConBan: number;
  canNangGram: number;
  noiBat: boolean;
  dangBan: boolean;
  thanhPhan: {
    dacSanSlug: string;
    dacSanTen: string;
    quyCachTen: string;
    soLuong: number;
    anh: Anh;
  }[];
};

function theHopQua(dm: DanhMucHang, hq: HopQuaDay): TheHopQua {
  const chiTiet = hq.thanhPhan.flatMap(({ quyCachId, soLuong }) => {
    for (const ds of dm.dacSan) {
      const qc = ds.quyCach.find((q) => q.id === quyCachId);
      if (qc) return [{ ds, qc, soLuong }];
    }
    return [];
  });
  const tinhTien: ThanhPhanHopQua[] = chiTiet.map(({ ds, qc, soLuong }) => ({
    giaBan: qc.giaBan,
    soLuong,
    tonKho: qc.tonKho,
    canNangGram: qc.canNangGram,
    dangBan: qc.trangThai === "dang_ban" && ds.trangThai === "dang_ban",
  }));
  const gia = giaHop(tinhTien, hq.phanTramGiam);
  const muaLe = giaMuaLe(tinhTien);
  return {
    slug: hq.slug,
    ten: hq.ten,
    moTa: hq.moTa,
    anh: anhDaiDien(hq.anh, hq.ten),
    gia,
    giaMuaLe: muaLe,
    tietKiem: muaLe - gia,
    soHopConBan: soHopConBan(tinhTien),
    canNangGram: canNangHop(tinhTien, hq.canNangVoGram),
    noiBat: hq.noiBat,
    dangBan: hq.trangThai === "dang_ban",
    thanhPhan: chiTiet.map(({ ds, qc, soLuong }) => ({
      dacSanSlug: ds.slug,
      dacSanTen: ds.ten,
      quyCachTen: qc.ten,
      soLuong,
      anh: qc.anh ? { url: qc.anh, alt: `${ds.ten} – ${qc.ten}` } : anhDaiDien(ds.anh, ds.ten),
    })),
  };
}

/** Hộp quà đang bán: hộp Nổi bật đứng đầu (như trang chủ), còn lại mới nhất trước. */
export function danhSachHopQua(dm: DanhMucHang): TheHopQua[] {
  return dm.hopQua
    .filter((h) => h.trangThai === "dang_ban")
    .sort((a, b) => Number(b.noiBat) - Number(a.noiBat) || b.taoLuc.getTime() - a.taoLuc.getTime() || b.id - a.id)
    .map((h) => theHopQua(dm, h));
}

export function chiTietHopQua(dm: DanhMucHang, slug: string) {
  const hq = dm.hopQua.find((h) => h.slug === slug);
  return hq ? { ...theHopQua(dm, hq), seoTitle: hq.seoTitle, seoDesc: hq.seoDesc } : null;
}

// ---------------------------------------------------------------------------
// Trang
// ---------------------------------------------------------------------------

export function trangChu(dm: DanhMucHang) {
  const hopQua = danhSachHopQua(dm);
  // Không có hộp Nổi bật thì lấy hộp mới nhất (mục 11.2).
  const hopQuaNoiBat = hopQua.find((h) => h.noiBat) ?? hopQua[0] ?? null;
  return {
    hopQuaNoiBat,
    hopQuaKhac: hopQua.filter((h) => h !== hopQuaNoiBat),
    bangDanhMuc: danhMucHien(dm).map((d) => ({
      danhMuc: tomTatDanhMuc(d),
      dacSan: dacSanHien(dm, (ds) => ds.danhMucId === d.id).map((ds) => theDacSan(dm, ds)),
    })),
    goiY: dacSanHien(dm).map((ds) => theDacSan(dm, ds)),
  };
}

export function trangDanhMuc(dm: DanhMucHang, slug: string) {
  const d = dm.danhMuc.find((x) => x.slug === slug);
  if (!d) return null;
  const dacSan = dacSanHien(dm, (ds) => ds.danhMucId === d.id).map((ds) => theDacSan(dm, ds));
  if (dacSan.length === 0) return null;
  return { danhMuc: d, dacSan, cacDanhMuc: danhMucHien(dm).map(tomTatDanhMuc) };
}

export function trangDiaDanh(dm: DanhMucHang, slug: string) {
  const d = dm.diaDanh.find((x) => x.slug === slug);
  if (!d) return null;
  const dacSan = dacSanHien(dm, (ds) => ds.diaDanhId === d.id).map((ds) => theDacSan(dm, ds));
  if (dacSan.length === 0) return null;
  return { diaDanh: d, dacSan, cacDanhMuc: danhMucHien(dm).map(tomTatDanhMuc) };
}

export function tongHopDiaDanh(dm: DanhMucHang) {
  const ketQua: Record<Mien, { diaDanh: DanhMucHang["diaDanh"][number]; mon: TheDacSan[] }[]> = {
    bac: [],
    trung: [],
    nam: [],
  };
  for (const d of diaDanhHien(dm)) {
    ketQua[d.mien].push({
      diaDanh: d,
      mon: dacSanHien(dm, (ds) => ds.diaDanhId === d.id).map((ds) => theDacSan(dm, ds)),
    });
  }
  return ketQua;
}

// ---------------------------------------------------------------------------
// Tìm kiếm
// ---------------------------------------------------------------------------

/** Chuỗi so khớp của Đặc sản: tên, tên Địa danh, tên các Quy cách đang bán. */
const chuoiTimDacSan = (dm: DanhMucHang, ds: DacSanDay) =>
  chuoiTim(ds.ten, dm.diaDanh.find((d) => d.id === ds.diaDanhId)?.ten ?? "", ...quyCachDangBan(ds).map((q) => q.ten));

/**
 * Tìm Đặc sản và Hộp quà đang hiện. Không phân biệt dấu, hoa thường, đ/d; mọi từ gõ vào
 * phải có mặt (thứ tự nào cũng được, khớp một phần từ). Đặc sản so với tên, tên các Quy cách
 * đang bán và tên Địa danh; Hộp quà so với tên. Từ khoá rỗng thì trả về null.
 */
export function timKiem(dm: DanhMucHang, tuKhoa: string) {
  const tu = tachTuKhoa(tuKhoa);
  if (tu.length === 0) return null;
  return {
    dacSan: dacSanHien(dm, (ds) => khopTuKhoa(tu, chuoiTimDacSan(dm, ds))).map((ds) => theDacSan(dm, ds)),
    hopQua: danhSachHopQua(dm).filter((h) => khopTuKhoa(tu, chuoiTim(h.ten))),
  };
}

/** Danh sách gợi ý khi gõ (gửi xuống trình duyệt một lần, lọc tại chỗ): cùng quy tắc với timKiem. */
export function chiMucGoiY(dm: DanhMucHang): MucGoiY[] {
  return [
    ...danhSachHopQua(dm).map((h): MucGoiY => ({
      ten: h.ten,
      duongDan: `/hop-qua/${h.slug}`,
      loai: "Hộp quà",
      phu: `${h.thanhPhan.length} món`,
      chuoi: chuoiTim(h.ten),
    })),
    ...dacSanHien(dm).map((ds): MucGoiY => ({
      ten: ds.ten,
      duongDan: `/dac-san/${ds.slug}`,
      loai: "Đặc sản",
      phu: dm.diaDanh.find((d) => d.id === ds.diaDanhId)?.ten ?? "",
      chuoi: chuoiTimDacSan(dm, ds),
    })),
  ];
}

export type ChiTietQuyCach = Pick<
  QuyCachDay,
  "slug" | "ten" | "khoiLuongTinh" | "giaBan" | "giaGoc" | "tonKho" | "anh" | "canNangGram"
>;

export function chiTietDacSan(dm: DanhMucHang, slug: string) {
  const ds = dm.dacSan.find((x) => x.slug === slug);
  if (!ds) return null;
  const diaDanh = dm.diaDanh.find((d) => d.id === ds.diaDanhId)!;
  const danhMuc = dm.danhMuc.find((d) => d.id === ds.danhMucId)!;
  const idQuyCach = new Set(ds.quyCach.map((q) => q.id));

  return {
    slug: ds.slug,
    ten: ds.ten,
    cauChuyen: ds.cauChuyen,
    dangBan: laDacSanHien(ds),
    seoTitle: ds.seoTitle,
    seoDesc: ds.seoDesc,
    anh: ds.anh.map(({ url, alt }) => ({ url, alt })),
    diaDanh: { slug: diaDanh.slug, ten: diaDanh.ten, mien: diaDanh.mien },
    danhMuc: tomTatDanhMuc(danhMuc),
    quyCach: quyCachDangBan(ds).map(
      ({ slug, ten, khoiLuongTinh, giaBan, giaGoc, tonKho, anh, canNangGram }): ChiTietQuyCach => ({
        slug,
        ten,
        khoiLuongTinh,
        giaBan,
        giaGoc,
        tonKho,
        anh,
        canNangGram,
      }),
    ),
    nhan: {
      tenHangHoa: ds.nhanTenHangHoa,
      thanhPhan: ds.nhanThanhPhan,
      xuatXu: ds.nhanXuatXu,
      donViChiuTrachNhiem: ds.nhanDonViChiuTrachNhiem,
      diaChiDonVi: ds.nhanDiaChiDonVi,
      hanSuDung: ds.nhanHanSuDung,
      huongDanSuDung: ds.nhanHuongDanSuDung,
      huongDanBaoQuan: ds.nhanHuongDanBaoQuan,
      canhBao: ds.nhanCanhBao,
      thongTinDinhDuong: ds.nhanThongTinDinhDuong,
      soTuCongBo: ds.nhanSoTuCongBo,
    },
    hopQuaChua: danhSachHopQua(dm)
      .filter((h) => dm.hopQua.find((x) => x.slug === h.slug)!.thanhPhan.some((t) => idQuyCach.has(t.quyCachId)))
      .map(({ slug, ten, gia, anh }) => ({ slug, ten, gia, anh })),
    cungDiaDanh: dacSanHien(dm, (x) => x.diaDanhId === ds.diaDanhId && x.id !== ds.id).map((x) =>
      theDacSan(dm, x),
    ),
  };
}

export type ChiTietDacSan = NonNullable<ReturnType<typeof chiTietDacSan>>;

/** Slug để prerender lúc build (generateStaticParams). */
export const slugDacSan = (dm: DanhMucHang) => dm.dacSan.map((d) => d.slug);
export const slugHopQua = (dm: DanhMucHang) => dm.hopQua.map((h) => h.slug);
export const slugDanhMucHien = (dm: DanhMucHang) => danhMucHien(dm).map((d) => d.slug);
export const slugDiaDanhHien = (dm: DanhMucHang) => diaDanhHien(dm).map((d) => d.slug);
