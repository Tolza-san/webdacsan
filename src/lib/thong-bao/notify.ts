import { and, desc, eq, inArray } from "drizzle-orm";
import type { Db } from "@/db";
import {
  banGhiDongY,
  cauHinhCuaHang,
  dongDon,
  donHang,
  logThongBao,
  nhatKyDon,
  phienBanChinhSach,
  type KenhThongBao,
} from "@/db/schema";
import { TRANG_CHINH_SACH } from "@/lib/chinh-sach";
import { dinhDangCanNang, dinhDangTien } from "@/lib/dinh-dang";
import { guiThat, type Env } from "@/lib/env";
import { emailDaHuy, emailDangGiao, emailXacNhanDon } from "./email";
import { linkTraCuu } from "@/lib/don-hang/may-trang-thai";
import { escapeHtml, guiEmailResend, guiTelegram } from "./kenh";
import type { DuLieuEmailDon } from "./kieu";

export type SuKien = "don_moi" | "dang_giao" | "da_huy" | "khach_huy";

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
      vietqr: null, // bước 6
    },
    chinhSach: phienBan.map((p) => ({
      tieuDe: TRANG_CHINH_SACH.find((t) => t.trang === p.trang)?.tieuDe ?? p.trang,
      soPhienBan: p.soPhienBan,
      url: urlPhienBan(appUrl, p.trang, p.soPhienBan),
    })),
    linkKhieuNai: `${appUrl}/chinh-sach/khieu-nai`,
  };
}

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
  ngu: { db: Db; env: Pick<Env, "APP_ENV" | "APP_URL" | "DEV_SEND_REAL" | "RESEND_API_KEY" | "EMAIL_FROM" | "TELEGRAM_BOT_TOKEN" | "TELEGRAM_CHAT_ID"> },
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

    if (suKien === "da_huy" || suKien === "khach_huy") {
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
            nutDatLai: null, // huỷ do quá hạn (VietQR): bước 6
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
