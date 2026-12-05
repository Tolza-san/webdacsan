import { and, asc, eq, gte, ne } from "drizzle-orm";
import type { Db } from "../index";
import {
  banGhiDongY,
  cauHinhCuaHang,
  dacSan,
  donHang,
  dongDon,
  giaoDichChuyenKhoan,
  nhatKyDon,
  phienBanChinhSach,
  quyCach,
  user,
  type PhuongThuc,
  type TrangThaiDon,
  type TrangThaiThanhToan,
} from "../schema";
import { danhSachXa, timTinh } from "@/lib/dia-gioi";
import { taoMaDon, taoToken } from "@/lib/don-hang/ma-don";
import { tinhPhiShip } from "@/lib/tien/phi-ship";

/**
 * Khách mẫu `khach@local.test` có đơn ở mọi trạng thái (mục 15.2), gồm một đơn Cần kiểm tra
 * và một Giao dịch chưa khớp. Chèn thẳng vào DB (không qua luồng đặt đơn, nên không gửi thông báo)
 * và KHÔNG trừ tồn kho: đây là dữ liệu tĩnh để xem giao diện, không phải đơn thật.
 * Chạy lại an toàn: đã có đơn của email này thì bỏ qua.
 */

export const EMAIL_KHACH_MAU = "khach@local.test";
const KHACH = { id: "khach-mau", hoTen: "Trần Thị Mẫu", sdt: "0987000111" };
/** Tránh Quy cách mà e2e dùng để đọc tồn kho (e2e/ho-tro/db.ts). */
const DAC_SAN_E2E = "me-xung-hue";
const TINH_NHAN = "01"; // Hà Nội: liên miền so với nơi gửi mặc định (TP. HCM)

type MauDon = {
  ten: string;
  phuongThuc: PhuongThuc;
  trangThaiDon: TrangThaiDon;
  trangThaiThanhToan: TrangThaiThanhToan;
  /** Số ngày trước hôm nay lúc đặt. */
  truocNgay: number;
  canKiemTra?: boolean;
  /** Các bước sau khi tạo đơn, ghi vào nhật ký. */
  buoc: { loai: string; tu: string; den: string; nguoiLam?: string; lyDo?: string }[];
  giaoHang?: boolean;
  /** Ngày thanh toán: số ngày trước hôm nay (0 = hôm nay). */
  thanhToanTruocNgay?: number;
  hoanTien?: boolean;
  giaoDich?: "du" | "thieu";
};

const AD = "admin:admin-mau";
const MAU: MauDon[] = [
  { ten: "COD chờ xác nhận", phuongThuc: "cod", trangThaiDon: "cho_xac_nhan", trangThaiThanhToan: "chua_thanh_toan", truocNgay: 0, buoc: [] },
  { ten: "VietQR chờ thanh toán", phuongThuc: "vietqr", trangThaiDon: "cho_xac_nhan", trangThaiThanhToan: "chua_thanh_toan", truocNgay: 0, buoc: [] },
  {
    ten: "COD đang chuẩn bị",
    phuongThuc: "cod",
    trangThaiDon: "dang_chuan_bi",
    trangThaiThanhToan: "chua_thanh_toan",
    truocNgay: 1,
    buoc: [{ loai: "xac_nhan", tu: "cho_xac_nhan", den: "dang_chuan_bi", nguoiLam: AD }],
  },
  {
    ten: "COD đang giao",
    phuongThuc: "cod",
    trangThaiDon: "dang_giao",
    trangThaiThanhToan: "chua_thanh_toan",
    truocNgay: 3,
    giaoHang: true,
    buoc: [
      { loai: "xac_nhan", tu: "cho_xac_nhan", den: "dang_chuan_bi", nguoiLam: AD },
      { loai: "giao_hang", tu: "dang_chuan_bi", den: "dang_giao", nguoiLam: AD },
    ],
  },
  {
    ten: "VietQR đã giao, đã thanh toán hôm nay",
    phuongThuc: "vietqr",
    trangThaiDon: "da_giao",
    trangThaiThanhToan: "da_thanh_toan",
    truocNgay: 5,
    giaoHang: true,
    thanhToanTruocNgay: 0,
    giaoDich: "du",
    buoc: [
      { loai: "nhan_tien", tu: "cho_xac_nhan", den: "dang_chuan_bi", nguoiLam: "he_thong" },
      { loai: "giao_hang", tu: "dang_chuan_bi", den: "dang_giao", nguoiLam: AD },
      { loai: "da_giao", tu: "dang_giao", den: "da_giao", nguoiLam: AD },
    ],
  },
  {
    ten: "COD đã giao, đã thanh toán",
    phuongThuc: "cod",
    trangThaiDon: "da_giao",
    trangThaiThanhToan: "da_thanh_toan",
    truocNgay: 12,
    giaoHang: true,
    thanhToanTruocNgay: 8,
    buoc: [
      { loai: "xac_nhan", tu: "cho_xac_nhan", den: "dang_chuan_bi", nguoiLam: AD },
      { loai: "giao_hang", tu: "dang_chuan_bi", den: "dang_giao", nguoiLam: AD },
      { loai: "da_giao", tu: "dang_giao", den: "da_giao", nguoiLam: AD },
    ],
  },
  {
    ten: "COD khách tự huỷ",
    phuongThuc: "cod",
    trangThaiDon: "da_huy",
    trangThaiThanhToan: "chua_thanh_toan",
    truocNgay: 6,
    buoc: [{ loai: "khach_huy", tu: "cho_xac_nhan", den: "da_huy", nguoiLam: "khach" }],
  },
  {
    ten: "VietQR đã huỷ sau khi trả tiền (chờ hoàn tiền)",
    phuongThuc: "vietqr",
    trangThaiDon: "da_huy",
    trangThaiThanhToan: "da_thanh_toan",
    truocNgay: 4,
    thanhToanTruocNgay: 4,
    giaoDich: "du",
    buoc: [
      { loai: "nhan_tien", tu: "cho_xac_nhan", den: "dang_chuan_bi", nguoiLam: "he_thong" },
      { loai: "admin_huy", tu: "dang_chuan_bi", den: "da_huy", nguoiLam: AD, lyDo: "Hết hàng tại kho (dữ liệu mẫu)" },
    ],
  },
  {
    ten: "VietQR đã huỷ, đã hoàn tiền",
    phuongThuc: "vietqr",
    trangThaiDon: "da_huy",
    trangThaiThanhToan: "da_hoan_tien",
    truocNgay: 20,
    thanhToanTruocNgay: 20,
    hoanTien: true,
    giaoDich: "du",
    buoc: [
      { loai: "nhan_tien", tu: "cho_xac_nhan", den: "dang_chuan_bi", nguoiLam: "he_thong" },
      { loai: "admin_huy", tu: "dang_chuan_bi", den: "da_huy", nguoiLam: AD, lyDo: "Khách đổi ý (dữ liệu mẫu)" },
      { loai: "hoan_tien", tu: "da_thanh_toan", den: "da_hoan_tien", nguoiLam: AD },
    ],
  },
  {
    ten: "VietQR cần kiểm tra (chuyển thiếu tiền)",
    phuongThuc: "vietqr",
    trangThaiDon: "cho_xac_nhan",
    trangThaiThanhToan: "chua_thanh_toan",
    truocNgay: 0,
    canKiemTra: true,
    giaoDich: "thieu",
    buoc: [{ loai: "can_kiem_tra", tu: "cho_xac_nhan", den: "cho_xac_nhan", nguoiLam: "he_thong", lyDo: "Chuyển thiếu 20.000đ" }],
  },
];

const MOT_NGAY = 86_400_000;
const TIEN_THIEU = 20_000;

export async function chenDonMau(db: Db, bayGio: Date = new Date()): Promise<void> {
  await db
    .insert(user)
    .values({
      id: KHACH.id,
      name: KHACH.hoTen,
      email: EMAIL_KHACH_MAU,
      emailVerified: true,
      vaiTro: "khach",
      hoTen: KHACH.hoTen,
      sdt: KHACH.sdt,
      nhanKhuyenMai: true,
      createdAt: new Date(bayGio.getTime() - 30 * MOT_NGAY),
      updatedAt: bayGio,
    })
    .onConflictDoNothing();

  const [daCo] = await db.select({ id: donHang.id }).from(donHang).where(eq(donHang.email, EMAIL_KHACH_MAU)).limit(1);
  if (daCo) return;

  const [cauHinh] = await db.select().from(cauHinhCuaHang).where(eq(cauHinhCuaHang.id, 1));
  if (!cauHinh) throw new Error("Chưa có Cấu hình cửa hàng: chạy seed cấu hình trước.");

  // Quy cách đang bán, còn nhiều hàng (không phải ca biên sắp hết), không phải món e2e dùng.
  const hang = await db
    .select({ id: quyCach.id, ten: quyCach.ten, giaBan: quyCach.giaBan, canNangGram: quyCach.canNangGram, dacSanTen: dacSan.ten })
    .from(quyCach)
    .innerJoin(dacSan, eq(dacSan.id, quyCach.dacSanId))
    .where(
      and(
        eq(quyCach.trangThai, "dang_ban"),
        eq(dacSan.trangThai, "dang_ban"),
        ne(dacSan.slug, DAC_SAN_E2E),
        gte(quyCach.tonKho, Math.max(20, cauHinh.nguongSapHet + 1)),
      ),
    )
    .orderBy(asc(quyCach.id))
    .limit(3);
  if (hang.length === 0) throw new Error("Không có Quy cách phù hợp để tạo đơn mẫu.");

  const tinh = timTinh(TINH_NHAN)!;
  const xa = danhSachXa(TINH_NHAN)[0]!;
  const taiKhoanNhan = {
    bin: cauHinh.nganHangBin,
    tenNganHang: cauHinh.nganHangTen,
    soTaiKhoan: cauHinh.soTaiKhoan,
    tenChuTaiKhoan: cauHinh.tenChuTaiKhoan,
  };
  const [pbBaoMat] = await db
    .select({ id: phienBanChinhSach.id })
    .from(phienBanChinhSach)
    .where(eq(phienBanChinhSach.trang, "bao_mat"))
    .orderBy(asc(phienBanChinhSach.soPhienBan))
    .limit(1);

  for (const [i, m] of MAU.entries()) {
    // Mỗi đơn 1–2 dòng, xoay vòng các Quy cách để danh sách trông khác nhau.
    const dong = [hang[i % hang.length], ...(i % 2 === 0 && hang.length > 1 ? [hang[(i + 1) % hang.length]] : [])].map(
      (q, j) => ({ ...q, soLuong: j === 0 ? 1 + (i % 3) : 1 }),
    );
    const tienHang = dong.reduce((t, d) => t + d.giaBan * d.soLuong, 0);
    const ship = tinhPhiShip({
      tinhNhanMa: TINH_NHAN,
      dong,
      tienHangSauGiam: tienHang,
      mienShip: false,
      cauHinh: {
        tinhGuiMa: cauHinh.tinhGuiMa,
        bangGia: cauHinh.bangPhiShip,
        canNangDongGoiGram: cauHinh.canNangDongGoiGram,
        nguongMienPhi: cauHinh.nguongMienPhi,
        gioiHanCanNangGram: cauHinh.gioiHanCanNangGram,
      },
    });
    if (!ship.ok) throw new Error("Đơn mẫu quá cân.");
    const tongTien = tienHang + ship.phiShip;

    // Đặt lúc 09:00 + i phút (giờ VN) của ngày cách đây `truocNgay` ngày, nhưng không vượt quá bây giờ.
    const taoLuc = new Date(Math.min(bayGio.getTime() - (MAU.length - i) * 60_000, bayGio.getTime() - m.truocNgay * MOT_NGAY));
    const sau = (phut: number) => new Date(Math.min(bayGio.getTime(), taoLuc.getTime() + phut * 60_000));
    const ngayThanhToan =
      m.thanhToanTruocNgay === undefined
        ? null
        : m.thanhToanTruocNgay === 0
          ? sau(5)
          : new Date(Math.min(bayGio.getTime(), Math.max(taoLuc.getTime(), bayGio.getTime() - m.thanhToanTruocNgay * MOT_NGAY)));

    const maDon = taoMaDon();
    const [don] = await db
      .insert(donHang)
      .values({
        maDon,
        token: taoToken(),
        userId: KHACH.id,
        hoTen: KHACH.hoTen,
        sdt: KHACH.sdt,
        email: EMAIL_KHACH_MAU,
        tinhMa: tinh.ma,
        tinhTen: tinh.ten,
        xaMa: xa.ma,
        xaTen: xa.ten,
        diaChiChiTiet: `${10 + i} Phố Mẫu`,
        ghiChu: i === 0 ? "Giao giờ hành chính (dữ liệu mẫu)" : null,
        phuongThuc: m.phuongThuc,
        trangThaiDon: m.trangThaiDon,
        trangThaiThanhToan: m.trangThaiThanhToan,
        canKiemTra: m.canKiemTra ?? false,
        tienHang,
        tienGiam: 0,
        phiShip: ship.phiShip,
        vungGiao: ship.vungGiao,
        canNangTinhPhiGram: ship.canNangTinhPhiGram,
        tongTien,
        taiKhoanNhan: m.phuongThuc === "vietqr" ? taiKhoanNhan : null,
        hanThanhToan: m.phuongThuc === "vietqr" ? new Date(taoLuc.getTime() + cauHinh.hanThanhToanGio * 3_600_000) : null,
        ngayThanhToan,
        hangVanChuyen: m.giaoHang ? "GHN" : null,
        maVanDon: m.giaoHang ? `GHNMAU${String(i).padStart(4, "0")}` : null,
        soTienHoan: m.hoanTien ? tongTien : null,
        ghiChuHoan: m.hoanTien ? "Đã chuyển khoản hoàn (dữ liệu mẫu)" : null,
        taoLuc,
        capNhatLuc: sau(m.buoc.length * 30),
      })
      .returning({ id: donHang.id });

    await db.insert(dongDon).values(
      dong.map((d) => ({
        donId: don.id,
        loai: "quy_cach" as const,
        quyCachId: d.id,
        ten: d.dacSanTen,
        tenQuyCach: d.ten,
        donGia: d.giaBan,
        soLuong: d.soLuong,
        canNangGram: d.canNangGram,
      })),
    );

    await db.insert(nhatKyDon).values([
      { donId: don.id, thoiDiem: taoLuc, nguoiLam: "khach", loai: "tao_don", den: "cho_xac_nhan/chua_thanh_toan" },
      ...m.buoc.map((b, j) => ({
        donId: don.id,
        thoiDiem: sau((j + 1) * 30),
        nguoiLam: b.nguoiLam ?? "he_thong",
        loai: b.loai,
        tu: b.tu,
        den: b.den,
        lyDo: b.lyDo ?? null,
      })),
    ]);

    if (m.giaoDich) {
      const soTien = m.giaoDich === "thieu" ? tongTien - TIEN_THIEU : tongTien;
      await db.insert(giaoDichChuyenKhoan).values({
        idGiaoDich: `mau-${maDon}`,
        soTien,
        noiDung: `${maDon} chuyen khoan`,
        thoiDiem: ngayThanhToan ?? sau(10),
        duLieuTho: { nguon: "seed", ma: maDon },
        donId: don.id,
        ketQua: m.giaoDich === "thieu" ? "can_kiem_tra" : "tu_xac_nhan",
        ghiChu: m.giaoDich === "thieu" ? `thiếu ${TIEN_THIEU.toLocaleString("vi-VN")}đ` : null,
      });
    }

    if (i === 0) {
      // Khách đồng ý nhận khuyến mãi ở đơn đầu (khớp với cờ trên tài khoản).
      await db.insert(banGhiDongY).values({
        loai: "khuyen_mai",
        phienBanChinhSachId: pbBaoMat?.id ?? null,
        dongY: true,
        donId: don.id,
        userId: KHACH.id,
        email: EMAIL_KHACH_MAU,
        sdt: KHACH.sdt,
        thoiDiem: taoLuc,
      });
    }
  }

  // Giao dịch chưa khớp mã đơn nào (để thử gán tay trong admin).
  await db
    .insert(giaoDichChuyenKhoan)
    .values({
      idGiaoDich: "mau-chua-khop-1",
      soTien: 150_000,
      noiDung: "CHUYEN TIEN MUA DAC SAN",
      thoiDiem: new Date(bayGio.getTime() - 2 * 3_600_000),
      duLieuTho: { nguon: "seed" },
      ketQua: "chua_khop",
      ghiChu: "Nội dung không chứa Mã đơn (dữ liệu mẫu)",
    })
    .onConflictDoNothing();
}
