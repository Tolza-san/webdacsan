import { eq } from "drizzle-orm";
import type { Db } from "@/db";
import { donHang, giaoDichChuyenKhoan, nhatKyDon, type KetQuaDoiSoat } from "@/db/schema";
import { quetDonQuaHan, thucHienThaoTac } from "@/lib/don-hang/thao-tac";
import { phanLoaiGiaoDich, tachMaDon } from "./doi-soat";
import type { GiaoDichChuanHoa } from "./provider";

export type KetQuaXuLy = {
  ketQua: KetQuaDoiSoat;
  giaoDichId: number | null;
  donId: number | null;
  /** Đơn vừa bị huỷ quá hạn trong lần quét trước khi đối soát (để gửi email). */
  donHuyQuaHan: number[];
};

/**
 * Xử lý một giao dịch báo về từ webhook (mục 6.2). Idempotent theo id giao dịch:
 * gửi lại cùng giao dịch thì trả "trung" và không làm gì thêm.
 */
export async function xuLyGiaoDich(db: Db, gd: GiaoDichChuanHoa, bayGio: Date): Promise<KetQuaXuLy> {
  const [daCo] = await db.select({ id: giaoDichChuyenKhoan.id }).from(giaoDichChuyenKhoan).where(eq(giaoDichChuyenKhoan.idGiaoDich, gd.id));
  if (daCo) return { ketQua: "trung", giaoDichId: daCo.id, donId: null, donHuyQuaHan: [] };

  const donHuyQuaHan = await quetDonQuaHan(db, bayGio);

  const maDon = tachMaDon(gd.noiDung, gd.maThanhToan);
  const [don] = maDon ? await db.select().from(donHang).where(eq(donHang.maDon, maDon)) : [];
  const { ketQua, ghiChu } = phanLoaiGiaoDich(don ?? null, gd.soTien);

  // Ghi giao dịch trước (UNIQUE): hai lần gửi đồng thời thì lần sau dừng ở đây.
  const [ghi] = await db
    .insert(giaoDichChuyenKhoan)
    .values({
      idGiaoDich: gd.id,
      soTien: gd.soTien,
      noiDung: gd.noiDung.slice(0, 500),
      thoiDiem: gd.thoiDiem,
      duLieuTho: gd.duLieuTho,
      donId: don?.id ?? null,
      ketQua,
      ghiChu,
    })
    .onConflictDoNothing()
    .returning({ id: giaoDichChuyenKhoan.id });
  if (!ghi) return { ketQua: "trung", giaoDichId: null, donId: null, donHuyQuaHan };

  if (don && ketQua === "tu_xac_nhan") {
    const kq = await thucHienThaoTac(db, don.id, { loai: "nhan_tien" }, { nguoi: "he_thong" }, bayGio);
    if (!kq.ok) {
      // Trạng thái vừa đổi (vd. vừa bị huỷ): chuyển sang Cần kiểm tra thay vì bỏ qua tiền.
      await danhDauCanKiemTra(db, don.id, ghi.id, "Không tự xác nhận được: trạng thái đơn vừa thay đổi", bayGio);
      return { ketQua: "can_kiem_tra", giaoDichId: ghi.id, donId: don.id, donHuyQuaHan };
    }
  } else if (don && ketQua === "can_kiem_tra") {
    await danhDauCanKiemTra(db, don.id, null, ghiChu, bayGio);
  }
  return { ketQua, giaoDichId: ghi.id, donId: don?.id ?? null, donHuyQuaHan };
}

async function danhDauCanKiemTra(db: Db, donId: number, giaoDichId: number | null, lyDo: string | null, bayGio: Date) {
  await db.transaction(async (tx) => {
    await tx.update(donHang).set({ canKiemTra: true, capNhatLuc: bayGio }).where(eq(donHang.id, donId));
    if (giaoDichId) await tx.update(giaoDichChuyenKhoan).set({ ketQua: "can_kiem_tra", ghiChu: lyDo }).where(eq(giaoDichChuyenKhoan.id, giaoDichId));
    await tx.insert(nhatKyDon).values({ donId, thoiDiem: bayGio, nguoiLam: "he_thong", loai: "can_kiem_tra", lyDo });
  });
}

/** Admin gán tay một giao dịch chưa khớp vào đơn (mục 6.2): đối soát lại như webhook. */
export async function ganGiaoDich(db: Db, giaoDichId: number, maDon: string, adminId: string, bayGio: Date) {
  const [gd] = await db.select().from(giaoDichChuyenKhoan).where(eq(giaoDichChuyenKhoan.id, giaoDichId));
  if (!gd || gd.ketQua !== "chua_khop") return { ok: false as const, loi: "Giao dịch không còn ở trạng thái chưa khớp." };
  const [don] = await db.select().from(donHang).where(eq(donHang.maDon, maDon.trim().toUpperCase()));
  if (!don) return { ok: false as const, loi: "Không tìm thấy đơn." };
  const { ketQua, ghiChu } = phanLoaiGiaoDich(don, gd.soTien);
  await db.update(giaoDichChuyenKhoan).set({ donId: don.id, ketQua, ghiChu: `Gán tay bởi admin. ${ghiChu ?? ""}`.trim() }).where(eq(giaoDichChuyenKhoan.id, gd.id));
  if (ketQua === "tu_xac_nhan") {
    const kq = await thucHienThaoTac(db, don.id, { loai: "nhan_tien" }, { nguoi: "admin", adminId }, bayGio);
    if (!kq.ok) {
      // Giống webhook: trạng thái vừa đổi thì chuyển sang Cần kiểm tra, không để giao dịch "tự xác nhận" mà đơn chưa trả.
      await danhDauCanKiemTra(db, don.id, gd.id, "Không xác nhận được: trạng thái đơn vừa thay đổi", bayGio);
      return { ok: true as const, ketQua: "can_kiem_tra" as const, donId: don.id, soTien: gd.soTien };
    }
  } else {
    await danhDauCanKiemTra(db, don.id, null, ghiChu, bayGio);
  }
  return { ok: true as const, ketQua, donId: don.id, soTien: gd.soTien };
}
