import type { Db } from "../index";
import {
  anhDacSan,
  anhHopQua,
  dacSan,
  danhMuc,
  diaDanh,
  hopQua,
  phienBanChinhSach,
  quyCach,
  thanhPhanHopQua,
} from "../schema";
import type { ChinhSachMau, DuLieuMau } from "./kieu";

/**
 * Chèn danh mục hàng mẫu. Bỏ qua nếu DB đã có Danh mục, để `db:seed` chạy lại không tạo trùng.
 * Trả về true nếu đã chèn.
 */
export async function chenDanhMucHang(db: Db, duLieu: DuLieuMau): Promise<boolean> {
  const daCo = await db.select({ id: danhMuc.id }).from(danhMuc).limit(1);
  if (daCo.length > 0) return false;

  await db.transaction(async (tx) => {
    const idDanhMuc = new Map<string, number>();
    for (const dm of duLieu.danhMuc) {
      const [r] = await tx.insert(danhMuc).values(dm).returning({ id: danhMuc.id });
      idDanhMuc.set(dm.slug, r.id);
    }

    const idDiaDanh = new Map<string, number>();
    for (const dd of duLieu.diaDanh) {
      const [r] = await tx.insert(diaDanh).values(dd).returning({ id: diaDanh.id });
      idDiaDanh.set(dd.slug, r.id);
    }

    const idQuyCach = new Map<string, number>(); // khoá: "<slug đặc sản>/<slug quy cách>"
    for (const ds of duLieu.dacSan) {
      const diaDanhId = idDiaDanh.get(ds.diaDanh);
      const danhMucId = idDanhMuc.get(ds.danhMuc);
      if (!diaDanhId || !danhMucId) {
        throw new Error(`Đặc sản ${ds.slug} trỏ tới Địa danh/Danh mục không tồn tại`);
      }
      const { nhan } = ds;
      const [r] = await tx
        .insert(dacSan)
        .values({
          slug: ds.slug,
          ten: ds.ten,
          diaDanhId,
          danhMucId,
          cauChuyen: ds.cauChuyen,
          trangThai: ds.trangThai,
          thuTu: ds.thuTu,
          nhanTenHangHoa: nhan.tenHangHoa,
          nhanThanhPhan: nhan.thanhPhan,
          nhanXuatXu: nhan.xuatXu,
          nhanDonViChiuTrachNhiem: nhan.donViChiuTrachNhiem,
          nhanDiaChiDonVi: nhan.diaChiDonVi,
          nhanHanSuDung: nhan.hanSuDung,
          nhanHuongDanSuDung: nhan.huongDanSuDung,
          nhanHuongDanBaoQuan: nhan.huongDanBaoQuan,
          nhanCanhBao: nhan.canhBao ?? null,
          nhanThongTinDinhDuong: nhan.thongTinDinhDuong ?? null,
          nhanSoTuCongBo: nhan.soTuCongBo ?? null,
        })
        .returning({ id: dacSan.id });

      if (ds.anh.length > 0) {
        await tx
          .insert(anhDacSan)
          .values(ds.anh.map((a, thuTu) => ({ dacSanId: r.id, url: a.url, alt: a.alt, thuTu })));
      }
      for (const [thuTu, qc] of ds.quyCach.entries()) {
        const [q] = await tx
          .insert(quyCach)
          .values({ ...qc, giaGoc: qc.giaGoc ?? null, anh: qc.anh ?? null, dacSanId: r.id, thuTu })
          .returning({ id: quyCach.id });
        idQuyCach.set(`${ds.slug}/${qc.slug}`, q.id);
      }
    }

    for (const hq of duLieu.hopQua) {
      const [r] = await tx
        .insert(hopQua)
        .values({
          slug: hq.slug,
          ten: hq.ten,
          moTa: hq.moTa,
          phanTramGiam: hq.phanTramGiam,
          canNangVoGram: hq.canNangVoGram,
          trangThai: hq.trangThai,
          noiBat: hq.noiBat,
        })
        .returning({ id: hopQua.id });
      if (hq.anh.length > 0) {
        await tx
          .insert(anhHopQua)
          .values(hq.anh.map((a, thuTu) => ({ hopQuaId: r.id, url: a.url, alt: a.alt, thuTu })));
      }
      await tx.insert(thanhPhanHopQua).values(
        hq.thanhPhan.map((tp) => {
          const quyCachId = idQuyCach.get(`${tp.dacSan}/${tp.quyCach}`);
          if (!quyCachId) throw new Error(`Hộp quà ${hq.slug} trỏ tới Quy cách không tồn tại`);
          return { hopQuaId: r.id, quyCachId, soLuong: tp.soLuong };
        }),
      );
    }
  });
  return true;
}

/** Tạo Phiên bản chính sách số 1 cho những trang chưa có phiên bản nào. */
export async function chenChinhSachV1(db: Db, noiDung: ChinhSachMau, ngayHieuLuc: Date) {
  const daCo = new Set(
    (await db.selectDistinct({ trang: phienBanChinhSach.trang }).from(phienBanChinhSach)).map(
      (r) => r.trang,
    ),
  );
  const moi = Object.entries(noiDung)
    .filter(([trang]) => !daCo.has(trang as keyof ChinhSachMau))
    .map(([trang, md]) => ({
      trang: trang as keyof ChinhSachMau,
      soPhienBan: 1,
      ngayHieuLuc,
      noiDung: md,
    }));
  if (moi.length > 0) await db.insert(phienBanChinhSach).values(moi);
}
