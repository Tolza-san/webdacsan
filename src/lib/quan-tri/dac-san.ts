import { and, eq, inArray, sql } from "drizzle-orm";
import type { Db } from "@/db";
import { doiTonKho } from "@/lib/ton-kho/ton-kho";
import { anhDacSan, dacSan, danhMuc, diaDanh, dongDon, quyCach, thanhPhanHopQua } from "@/db/schema";
import type { DacSanDay } from "@/lib/danh-muc-hang/tai";
import { ghiSlugCu, slugDaDung, xoaSlugCu } from "./chung";
import type { DacSanDauVao, KetQuaGhi, KetQuaXoa } from "./dau-vao";
import { truongConThieu } from "./kiem-tra-dac-san";

/**
 * Ghi Đặc sản từ Form Đặc sản (mục 12): thông tin chung, nhãn, ảnh, bảng Quy cách lưu cùng một lần.
 * Quy tắc (mục 3.1):
 * - Chỉ Đang bán được khi đủ trường bắt buộc (`truongConThieu`).
 * - Quy cách đã có trong đơn (dòng lẻ, hoặc trong thành phần JSON của dòng Hộp quà) hay đang là
 *   thành phần của Hộp quà thì chỉ ẩn được; Đặc sản có Quy cách như vậy không xoá được.
 * - Slug đổi thì lưu slug cũ.
 */

/** Các Quy cách (trong `ids`) đã có trong đơn hoặc đang là thành phần của một Hộp quà. */
export async function quyCachDaDung(db: Db, ids: readonly number[]): Promise<Set<number>> {
  if (ids.length === 0) return new Set();
  const [trongDong, trongHop, trongJson] = await Promise.all([
    db.selectDistinct({ id: dongDon.quyCachId }).from(dongDon).where(inArray(dongDon.quyCachId, [...ids])),
    db.selectDistinct({ id: thanhPhanHopQua.quyCachId }).from(thanhPhanHopQua).where(inArray(thanhPhanHopQua.quyCachId, [...ids])),
    db.all<{ id: number }>(sql`
      SELECT DISTINCT CAST(json_extract(j.value, '$.quyCachId') AS INTEGER) AS id
      FROM ${dongDon} d, json_each(d.thanh_phan) j
      WHERE d.thanh_phan IS NOT NULL`),
  ]);
  const tapIds = new Set(ids);
  return new Set(
    [...trongDong, ...trongHop, ...trongJson].map((r) => Number(r.id)).filter((x) => tapIds.has(x)),
  );
}

/** Dữ liệu form từ bản ghi đã tải (trang sửa và test dùng). */
export function dacSanThanhDauVao(ds: DacSanDay): DacSanDauVao & { quyCach: (DacSanDauVao["quyCach"][number] & { id: number })[] } {
  return {
    ten: ds.ten,
    slug: ds.slug,
    diaDanhId: ds.diaDanhId,
    danhMucId: ds.danhMucId,
    cauChuyen: ds.cauChuyen,
    trangThai: ds.trangThai,
    thuTu: ds.thuTu,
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
    anh: ds.anh.map(({ url, alt }) => ({ url, alt })),
    quyCach: ds.quyCach.map((q) => ({
      id: q.id,
      ten: q.ten,
      slug: q.slug,
      khoiLuongTinh: q.khoiLuongTinh,
      giaBan: q.giaBan,
      giaGoc: q.giaGoc,
      canNangGram: q.canNangGram,
      tonKho: q.tonKho,
      trangThai: q.trangThai,
    })),
    seoTitle: ds.seoTitle,
    seoDesc: ds.seoDesc,
  };
}

const LOI_DA_DUNG = "đã có trong đơn hoặc trong Hộp quà nên chỉ ẩn được, không xoá được";

/**
 * `nguoiLam`: ghi vào Nhật ký tồn kho khi tạo Quy cách mới có tồn kho ban đầu.
 * Tồn kho của Quy cách đã có **không** sửa ở đây (đổi ở trang Tồn kho, có lý do): ghi đè số từ form
 * sẽ làm mất phần đã trừ của các đơn đặt trong lúc admin đang sửa.
 */
export async function luuDacSan(db: Db, id: number | null, dv: DacSanDauVao, nguoiLam = "admin"): Promise<KetQuaGhi> {
  if (dv.trangThai === "dang_ban") {
    const thieu = truongConThieu(dv);
    if (thieu.length > 0) return { ok: false, loi: "Chưa đủ thông tin để Đang bán.", thieu };
  }
  const [[dd], [dm]] = await Promise.all([
    db.select({ id: diaDanh.id }).from(diaDanh).where(eq(diaDanh.id, dv.diaDanhId)),
    db.select({ id: danhMuc.id }).from(danhMuc).where(eq(danhMuc.id, dv.danhMucId)),
  ]);
  if (!dd) return { ok: false, loi: "Địa danh không tồn tại." };
  if (!dm) return { ok: false, loi: "Danh mục không tồn tại." };
  if (await slugDaDung(db, dacSan, dv.slug, id)) return { ok: false, loi: `Slug "${dv.slug}" đã có Đặc sản khác dùng.` };

  let truoc: { slug: string } | undefined;
  let qcCu: { id: number; ten: string }[] = [];
  if (id !== null) {
    [truoc] = await db.select({ slug: dacSan.slug }).from(dacSan).where(eq(dacSan.id, id));
    if (!truoc) return { ok: false, loi: "Không tìm thấy Đặc sản." };
    qcCu = await db.select({ id: quyCach.id, ten: quyCach.ten }).from(quyCach).where(eq(quyCach.dacSanId, id));
  }
  const idCu = new Set(qcCu.map((q) => q.id));
  if (dv.quyCach.some((q) => q.id !== undefined && !idCu.has(q.id))) {
    return { ok: false, loi: "Có Quy cách không thuộc Đặc sản này. Tải lại trang rồi thử lại." };
  }
  const idGiuLai = new Set(dv.quyCach.flatMap((q) => (q.id === undefined ? [] : [q.id])));
  const bo = qcCu.filter((q) => !idGiuLai.has(q.id));
  const daDung = await quyCachDaDung(db, bo.map((q) => q.id));
  if (daDung.size > 0) {
    const ten = bo.filter((q) => daDung.has(q.id)).map((q) => q.ten).join(", ");
    return { ok: false, loi: `Quy cách ${ten} ${LOI_DA_DUNG}.` };
  }

  const giaTri = {
    slug: dv.slug,
    ten: dv.ten,
    diaDanhId: dv.diaDanhId,
    danhMucId: dv.danhMucId,
    cauChuyen: dv.cauChuyen,
    trangThai: dv.trangThai,
    thuTu: dv.thuTu,
    nhanTenHangHoa: dv.nhan.tenHangHoa,
    nhanThanhPhan: dv.nhan.thanhPhan,
    nhanXuatXu: dv.nhan.xuatXu,
    nhanDonViChiuTrachNhiem: dv.nhan.donViChiuTrachNhiem,
    nhanDiaChiDonVi: dv.nhan.diaChiDonVi,
    nhanHanSuDung: dv.nhan.hanSuDung,
    nhanHuongDanSuDung: dv.nhan.huongDanSuDung,
    nhanHuongDanBaoQuan: dv.nhan.huongDanBaoQuan,
    nhanCanhBao: dv.nhan.canhBao,
    nhanThongTinDinhDuong: dv.nhan.thongTinDinhDuong,
    nhanSoTuCongBo: dv.nhan.soTuCongBo,
    seoTitle: dv.seoTitle,
    seoDesc: dv.seoDesc,
  };

  const idMoi = await db.transaction(async (tx) => {
    let dsId: number;
    if (id === null) {
      [{ id: dsId }] = await tx.insert(dacSan).values(giaTri).returning({ id: dacSan.id });
    } else {
      dsId = id;
      await tx.update(dacSan).set(giaTri).where(eq(dacSan.id, id));
      await ghiSlugCu(tx, "dac_san", id, truoc!.slug, dv.slug);
    }

    await tx.delete(anhDacSan).where(eq(anhDacSan.dacSanId, dsId));
    if (dv.anh.length > 0) {
      await tx.insert(anhDacSan).values(dv.anh.map((a, thuTu) => ({ dacSanId: dsId, url: a.url, alt: a.alt, thuTu })));
    }

    if (bo.length > 0) {
      await tx.delete(quyCach).where(and(eq(quyCach.dacSanId, dsId), inArray(quyCach.id, bo.map((q) => q.id))));
    }
    // Đặt slug tạm trước để đổi chéo slug giữa hai dòng không vướng ràng buộc UNIQUE (dacSanId, slug).
    for (const q of dv.quyCach) {
      if (q.id !== undefined) await tx.update(quyCach).set({ slug: `__${q.id}` }).where(eq(quyCach.id, q.id));
    }
    for (const [thuTu, q] of dv.quyCach.entries()) {
      const giaTriQc = {
        ten: q.ten,
        slug: q.slug,
        khoiLuongTinh: q.khoiLuongTinh,
        giaBan: q.giaBan,
        giaGoc: q.giaGoc,
        canNangGram: q.canNangGram,
        trangThai: q.trangThai,
        thuTu,
      };
      if (q.id !== undefined) await tx.update(quyCach).set(giaTriQc).where(eq(quyCach.id, q.id));
      else {
        // Quy cách mới: tạo với tồn kho 0 rồi nhập số ban đầu qua nhật ký.
        const [moi] = await tx.insert(quyCach).values({ ...giaTriQc, tonKho: 0, dacSanId: dsId }).returning({ id: quyCach.id });
        if (q.tonKho > 0) await doiTonKho(tx, moi.id, q.tonKho, { lyDo: "nhap_hang", nguoiLam, bayGio: new Date(), ghiChu: "Tồn kho ban đầu" });
      }
    }
    return dsId;
  });
  return { ok: true, id: idMoi };
}

export async function xoaDacSan(db: Db, id: number): Promise<KetQuaXoa> {
  const qcs = await db.select({ id: quyCach.id }).from(quyCach).where(eq(quyCach.dacSanId, id));
  if ((await quyCachDaDung(db, qcs.map((q) => q.id))).size > 0) {
    return { ok: false, loi: `Đặc sản ${LOI_DA_DUNG}. Hãy chuyển sang Ẩn.` };
  }
  await db.transaction(async (tx) => {
    await tx.delete(quyCach).where(eq(quyCach.dacSanId, id));
    await tx.delete(anhDacSan).where(eq(anhDacSan.dacSanId, id));
    await xoaSlugCu(tx, "dac_san", id);
    await tx.delete(dacSan).where(eq(dacSan.id, id));
  });
  return { ok: true };
}
