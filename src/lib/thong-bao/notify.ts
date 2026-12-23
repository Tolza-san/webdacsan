import { and, desc, eq, inArray } from "drizzle-orm";
import type { Db } from "@/db";
import {
  banGhiDongY,
  cauHinhCuaHang,
  dongDon,
  donHang,
  hoiThoai,
  logThongBao,
  nhatKyDon,
  phienBanChinhSach,
  user,
  type KenhThongBao,
} from "@/db/schema";
import { TRANG_CHINH_SACH } from "@/lib/chinh-sach";
import { dinhDangCanNang, dinhDangTien } from "@/lib/dinh-dang";
import { guiThat, type Env } from "@/lib/env";
import { vuotGioiHanEmail } from "@/lib/gioi-han/email";
import { gioiHanBat } from "@/lib/gioi-han/tan-suat";
import { tenKhach } from "@/lib/hoi-thoai/hoi-thoai";
import { emailDaGiao, emailDaHoanTien, emailDaHuy, emailDaNhanThanhToan, emailDangGiao, emailXacNhanDon } from "./email";
import { linkTraCuu } from "@/lib/don-hang/may-trang-thai";
import { escapeHtml, guiEmailResend, guiTelegram } from "./kenh";
import type { DuLieuEmailDon } from "./kieu";

export type SuKien =
  | "don_moi"
  | "dang_giao"
  | "da_huy"
  | "khach_huy"
  | "huy_qua_han"
  | "nhan_tien_tu_dong"
  | "nhan_tien_tay"
  | "can_kiem_tra"
  // [P2] email phụ: chỉ email cho khách, không Telegram.
  | "da_giao"
  | "da_hoan_tien";

const TEN_VUNG_GIAO = { noi_tinh: "Nội tỉnh", noi_mien: "Nội miền", lien_mien: "Liên miền" } as const;

/** Link tới đúng một Phiên bản chính sách (để email dẫn tới bản khách đã đồng ý). */
export const urlPhienBan = (appUrl: string, trang: string, so: number) => {
  const t = TRANG_CHINH_SACH.find((x) => x.trang === trang);
  return `${appUrl}${t?.duongDan ?? "/"}/phien-ban/${so}`;
};

/** Dựng dữ liệu cho email xác nhận từ DB (bản sao trên đơn, không đọc lại giá hiện tại). */
export async function duLieuEmailDon(db: Db, donId: number, appUrl: string): Promise<DuLieuEmailDon> {
  const [don] = await db.select().from(donHang).where(eq(donHang.id, donId));
  if (!don) throw new Error(`Không có đơn ${donId}`);
  const [cauHinh] = await db.select().from(cauHinhCuaHang).where(eq(cauHinhCuaHang.id, 1));
  const dong = await db.select().from(dongDon).where(eq(dongDon.donId, donId));
  const idPhienBan = (
    await db.select({ id: banGhiDongY.phienBanChinhSachId }).from(banGhiDongY).where(eq(banGhiDongY.donId, donId))
  )
    .map((r) => r.id)
    .filter((id): id is number => id !== null);
  const phienBan = idPhienBan.length
    ? await db.select().from(phienBanChinhSach).where(inArray(phienBanChinhSach.id, idPhienBan))
    : [];

  return {
    cuaHang: {
      ten: cauHinh.tenCuaHang,
      khauHieu: cauHinh.khauHieu,
      phapLy: {
        tenChuThe: cauHinh.phapLyTenChuThe,
        diaChi: cauHinh.phapLyDiaChi,
        mst: cauHinh.phapLyMst,
        sdt: cauHinh.phapLySdt,
        email: cauHinh.phapLyEmail,
      },
    },
    don: {
      maDon: don.maDon,
      linkDon: `${appUrl}/don-hang/${don.token}`,
      phuongThuc: don.phuongThuc,
      taoLuc: don.taoLuc,
      dong: dong.map((d) => ({
        ten: d.ten,
        tenQuyCach: d.tenQuyCach,
        donGia: d.donGia,
        soLuong: d.soLuong,
        thanhTien: d.donGia * d.soLuong,
        thanhPhan: d.thanhPhan?.map((tp) => ({ ten: tp.dacSan, quyCach: tp.quyCach, soLuong: tp.soLuong })) ?? null,
      })),
      tienHang: don.tienHang,
      maGiamGia: don.maGiamGia?.ma ?? null,
      tienGiam: don.tienGiam,
      phiShip: don.phiShip,
      vungGiaoTen: TEN_VUNG_GIAO[don.vungGiao],
      canNangTinhPhi: dinhDangCanNang(don.canNangTinhPhiGram),
      tongTien: don.tongTien,
      nguoiNhan: {
        hoTen: don.hoTen,
        sdt: don.sdt,
        email: don.email,
        diaChi: `${don.diaChiChiTiet}, ${don.xaTen}, ${don.tinhTen}`,
        ghiChu: don.ghiChu,
      },
      vietqr:
        don.phuongThuc === "vietqr" && don.trangThaiThanhToan === "chua_thanh_toan" && don.taiKhoanNhan && don.hanThanhToan
          ? {
              anhQrUrl: `${appUrl}/api/qr/${don.token}.png`,
              soTien: don.tongTien,
              noiDung: don.maDon,
              soTaiKhoan: don.taiKhoanNhan.soTaiKhoan,
              tenNganHang: don.taiKhoanNhan.tenNganHang,
              chuTaiKhoan: don.taiKhoanNhan.tenChuTaiKhoan,
              hanThanhToan: don.hanThanhToan,
            }
          : null,
    },
    chinhSach: phienBan.map((p) => ({
      tieuDe: TRANG_CHINH_SACH.find((t) => t.trang === p.trang)?.tieuDe ?? p.trang,
      soPhienBan: p.soPhienBan,
      url: urlPhienBan(appUrl, p.trang, p.soPhienBan),
    })),
    linkKhieuNai: `${appUrl}/chinh-sach/khieu-nai`,
  };
}

export type EnvThongBao = Pick<Env, "APP_ENV" | "APP_URL" | "DEV_SEND_REAL" | "RESEND_API_KEY" | "EMAIL_FROM" | "TELEGRAM_BOT_TOKEN" | "TELEGRAM_CHAT_ID" | "GIOI_HAN_TAN_SUAT">;

type Thu = {
  kenh: KenhThongBao;
  nguoiNhan: string;
  tieuDe: string | null;
  noiDung: string;
  noiDungText: string | null;
  gui: () => Promise<void>;
  coTheGui: boolean;
};

/**
 * Gửi thông báo cho một sự kiện của đơn (mục 9.1). Gọi trong after(), sau khi ghi DB.
 * Không bao giờ ném lỗi ra ngoài: lỗi gửi được ghi vào log, không làm hỏng nghiệp vụ.
 * Chống gửi trùng: mỗi (sự kiện, kênh, đơn) chỉ có một dòng log.
 */
export async function notify(
  suKien: SuKien,
  donId: number,
  ngu: { db: Db; env: EnvThongBao; soTienNhan?: number },
): Promise<void> {
  const { db, env } = ngu;
  try {
    const duLieu = await duLieuEmailDon(db, donId, env.APP_URL);
    const that = guiThat(env);
    const thuGui: Thu[] = [];

    const [don] = await db.select().from(donHang).where(eq(donHang.id, donId));
    const thuEmail = (email: { tieuDe: string; html: string; text: string }): Thu => ({
      kenh: "email",
      nguoiNhan: duLieu.don.nguoiNhan.email,
      tieuDe: email.tieuDe,
      noiDung: email.html,
      noiDungText: email.text,
      coTheGui: that && Boolean(env.RESEND_API_KEY && env.EMAIL_FROM),
      gui: () => guiEmailResend(env, { den: duLieu.don.nguoiNhan.email, ...email, traLoiVe: duLieu.cuaHang.phapLy.email || undefined }),
    });
    const thuTelegram = (html: string): Thu => ({
      kenh: "telegram",
      nguoiNhan: env.TELEGRAM_CHAT_ID ?? "(chưa cấu hình)",
      tieuDe: null,
      noiDung: html,
      noiDungText: null,
      coTheGui: that && Boolean(env.TELEGRAM_BOT_TOKEN && env.TELEGRAM_CHAT_ID),
      gui: () => guiTelegram(env, { html, nut: { chu: "Mở trong admin", url: `${env.APP_URL}/admin/don-hang/${duLieu.don.maDon}` } }),
    });

    if (suKien === "dang_giao") {
      thuGui.push(
        thuEmail(
          await emailDangGiao({
            cuaHang: duLieu.cuaHang,
            maDon: duLieu.don.maDon,
            linkDon: duLieu.don.linkDon,
            hangVanChuyen: don.hangVanChuyen ?? "",
            maVanDon: don.maVanDon ?? "",
            linkTraCuu: don.hangVanChuyen && don.maVanDon ? linkTraCuu(don.hangVanChuyen, don.maVanDon) : null,
          }),
        ),
      );
    }

    if (suKien === "da_giao") {
      thuGui.push(
        thuEmail(
          await emailDaGiao({
            cuaHang: duLieu.cuaHang,
            maDon: duLieu.don.maDon,
            linkDon: duLieu.don.linkDon,
            linkDoiTra: `${env.APP_URL}${TRANG_CHINH_SACH.find((t) => t.trang === "doi_tra")?.duongDan ?? "/"}`,
            linkKhieuNai: duLieu.linkKhieuNai,
          }),
        ),
      );
    }

    if (suKien === "da_hoan_tien") {
      thuGui.push(
        thuEmail(
          await emailDaHoanTien({
            cuaHang: duLieu.cuaHang,
            maDon: duLieu.don.maDon,
            linkDon: duLieu.don.linkDon,
            // Admin có thể hoàn một phần (mục 5.3): dùng số đã ghi nhận, thiếu thì coi như hoàn đủ.
            soTien: don.soTienHoan ?? duLieu.don.tongTien,
          }),
        ),
      );
    }

    if (suKien === "nhan_tien_tu_dong" || suKien === "nhan_tien_tay") {
      thuGui.push(
        thuEmail(
          await emailDaNhanThanhToan({
            cuaHang: duLieu.cuaHang,
            maDon: duLieu.don.maDon,
            linkDon: duLieu.don.linkDon,
            soTien: ngu.soTienNhan ?? duLieu.don.tongTien,
          }),
        ),
      );
      // Telegram chỉ báo khi tự xác nhận (mục 9.1).
      if (suKien === "nhan_tien_tu_dong") {
        thuGui.push(thuTelegram(`✅ Đã nhận tiền <b>${duLieu.don.maDon}</b> · ${dinhDangTien(ngu.soTienNhan ?? duLieu.don.tongTien)} (tự xác nhận)`));
      }
    }

    if (suKien === "can_kiem_tra") {
      thuGui.push(
        thuTelegram(
          `⚠️ Cần kiểm tra <b>${duLieu.don.maDon}</b> · nhận ${dinhDangTien(ngu.soTienNhan ?? 0)} / cần ${dinhDangTien(duLieu.don.tongTien)}`,
        ),
      );
    }

    if (suKien === "da_huy" || suKien === "khach_huy" || suKien === "huy_qua_han") {
      const [nk] = await db
        .select({ lyDo: nhatKyDon.lyDo })
        .from(nhatKyDon)
        .where(and(eq(nhatKyDon.donId, donId), inArray(nhatKyDon.loai, ["admin_huy", "khach_huy", "huy_qua_han"])))
        .orderBy(desc(nhatKyDon.id))
        .limit(1);
      thuGui.push(
        thuEmail(
          await emailDaHuy({
            cuaHang: duLieu.cuaHang,
            maDon: duLieu.don.maDon,
            linkDon: duLieu.don.linkDon,
            lyDo: suKien === "khach_huy" ? "Bạn đã tự huỷ đơn." : (nk?.lyDo ?? "Không rõ"),
            daThanhToan: don.trangThaiThanhToan === "da_thanh_toan",
            // Huỷ do quá hạn: nút "Đặt lại" dẫn về cửa hàng để đặt lại đơn (mục 9.2).
            nutDatLai: suKien === "huy_qua_han" ? `${env.APP_URL}/` : null,
          }),
        ),
      );
      // Telegram chỉ báo khi khách tự huỷ (mục 9.1).
      if (suKien === "khach_huy") {
        thuGui.push(thuTelegram(`↩️ Khách tự huỷ <b>${duLieu.don.maDon}</b> · ${dinhDangTien(duLieu.don.tongTien)}`));
      }
    }

    if (suKien === "don_moi") {
      const email = await emailXacNhanDon(duLieu);
      thuGui.push({
        kenh: "email",
        nguoiNhan: duLieu.don.nguoiNhan.email,
        tieuDe: email.tieuDe,
        noiDung: email.html,
        noiDungText: email.text,
        coTheGui: that && Boolean(env.RESEND_API_KEY && env.EMAIL_FROM),
        gui: () =>
          guiEmailResend(env, {
            den: duLieu.don.nguoiNhan.email,
            ...email,
            traLoiVe: duLieu.cuaHang.phapLy.email || undefined,
          }),
      });
      // Telegram chỉ gồm Mã đơn, tên người đặt, số tiền (mục 9.1).
      const html = `🛒 Đơn mới <b>${duLieu.don.maDon}</b> · ${duLieu.don.phuongThuc === "cod" ? "COD" : "VietQR"} · ${dinhDangTien(duLieu.don.tongTien)} · ${escapeHtml(duLieu.don.nguoiNhan.hoTen)}`;
      const nut = { chu: "Mở trong admin", url: `${env.APP_URL}/admin/don-hang/${duLieu.don.maDon}` };
      thuGui.push({
        kenh: "telegram",
        nguoiNhan: env.TELEGRAM_CHAT_ID ?? "(chưa cấu hình)",
        tieuDe: null,
        noiDung: html,
        noiDungText: null,
        coTheGui: that && Boolean(env.TELEGRAM_BOT_TOKEN && env.TELEGRAM_CHAT_ID),
        gui: () => guiTelegram(env, { html, nut }),
      });
    }

    for (const thu of thuGui) {
      const [log] = await db
        .insert(logThongBao)
        .values({
          suKien,
          kenh: thu.kenh,
          nguoiNhan: thu.nguoiNhan,
          donId,
          trangThai: "da_luu",
          tieuDe: thu.tieuDe,
          // Khi gửi thật (production) không giữ bản sao nội dung: có dữ liệu cá nhân và link bí mật của đơn.
          noiDung: thu.coTheGui ? "(không lưu nội dung khi gửi thật)" : thu.noiDung,
          noiDungText: thu.coTheGui ? null : thu.noiDungText,
        })
        .onConflictDoNothing()
        .returning({ id: logThongBao.id });
      if (!log) continue; // đã gửi trước đó

      if (!thu.coTheGui) {
        if (env.APP_ENV === "local") {
          console.info(`[hộp thư dev] ${thu.kenh} → ${thu.nguoiNhan}: ${thu.tieuDe ?? thu.noiDung}`);
        }
        continue;
      }
      // Giới hạn số email gửi tới một địa chỉ mỗi giờ (mục 17.5): bỏ qua và ghi lý do vào log.
      if (thu.kenh === "email" && gioiHanBat(env) && (await vuotGioiHanEmail(db, thu.nguoiNhan, new Date()))) {
        await db.update(logThongBao).set({ trangThai: "loi", loi: "Vượt giới hạn email mỗi giờ" }).where(eq(logThongBao.id, log.id));
        console.warn(JSON.stringify({ su_kien: "notify_gioi_han_email", donId }));
        continue;
      }
      try {
        await thu.gui();
        await db.update(logThongBao).set({ trangThai: "da_gui" }).where(eq(logThongBao.id, log.id));
      } catch (e) {
        await db
          .update(logThongBao)
          .set({ trangThai: "loi", loi: String(e).slice(0, 500) })
          .where(and(eq(logThongBao.id, log.id)));
        console.error(JSON.stringify({ su_kien: "notify_loi", kenh: thu.kenh, donId, loi: String(e) }));
      }
    }
  } catch (e) {
    console.error(JSON.stringify({ su_kien: "notify_loi", donId, loi: String(e) }));
  }
}

/** Telegram ❓ cho giao dịch không khớp đơn nào (mục 9.1). Không có đơn nên không có nút admin đơn. */
export async function notifyChuaKhop(db: Db, env: EnvThongBao, gd: { soTien: number; noiDung: string }): Promise<void> {
  try {
    const html = `❓ Giao dịch chưa khớp · nhận ${dinhDangTien(gd.soTien)} · nội dung "${escapeHtml(gd.noiDung.slice(0, 100))}"`;
    const coTheGui = guiThat(env) && Boolean(env.TELEGRAM_BOT_TOKEN && env.TELEGRAM_CHAT_ID);
    const [log] = await db
      .insert(logThongBao)
      .values({ suKien: "chua_khop", kenh: "telegram", nguoiNhan: env.TELEGRAM_CHAT_ID ?? "(chưa cấu hình)", trangThai: "da_luu", noiDung: html })
      .returning({ id: logThongBao.id });
    if (!coTheGui) {
      if (env.APP_ENV === "local") console.info(`[hộp thư dev] telegram: ${html}`);
      return;
    }
    await guiTelegram(env, { html, nut: { chu: "Mở trong admin", url: `${env.APP_URL}/admin/giao-dich` } });
    await db.update(logThongBao).set({ trangThai: "da_gui" }).where(eq(logThongBao.id, log.id));
  } catch (e) {
    console.error(JSON.stringify({ su_kien: "notify_loi", loai: "chua_khop", loi: String(e) }));
  }
}

/**
 * Telegram 💬 khi khách nhắn sau một quãng Hội thoại im lặng (ticket 20, Q3/Q13). Không gửi nội dung tin;
 * chỉ tên hiển thị của khách và nút mở Hội thoại trong admin.
 */
export async function notifyHoiThoai(db: Db, env: EnvThongBao, hoiThoaiId: number): Promise<void> {
  try {
    const [ht] = await db
      .select({ id: hoiThoai.id, lienHe: hoiThoai.lienHe, email: user.email })
      .from(hoiThoai)
      .leftJoin(user, eq(user.id, hoiThoai.userId))
      .where(eq(hoiThoai.id, hoiThoaiId));
    if (!ht) return;
    const html = `💬 Tin nhắn mới · ${escapeHtml(tenKhach(ht))}`;
    const coTheGui = guiThat(env) && Boolean(env.TELEGRAM_BOT_TOKEN && env.TELEGRAM_CHAT_ID);
    const [log] = await db
      .insert(logThongBao)
      .values({
        suKien: "tin_hoi_thoai",
        kenh: "telegram",
        nguoiNhan: env.TELEGRAM_CHAT_ID ?? "(chưa cấu hình)",
        trangThai: "da_luu",
        // Gửi thật thì không giữ bản sao: có email/SĐT khách, mà Hội thoại có thể bị xoá sau đó.
        noiDung: coTheGui ? "(không lưu nội dung khi gửi thật)" : html,
      })
      .returning({ id: logThongBao.id });
    if (!coTheGui) {
      if (env.APP_ENV === "local") console.info(`[hộp thư dev] telegram: ${html}`);
      return;
    }
    await guiTelegram(env, { html, nut: { chu: "Mở hội thoại", url: `${env.APP_URL}/admin/hoi-thoai/${ht.id}` } });
    await db.update(logThongBao).set({ trangThai: "da_gui" }).where(eq(logThongBao.id, log.id));
  } catch (e) {
    console.error(JSON.stringify({ su_kien: "notify_loi", loai: "tin_hoi_thoai", loi: String(e) }));
  }
}
