import { and, eq } from "drizzle-orm";
import type { Db } from "@/db";
import { donHang } from "@/db/schema";
import { dinhDangCho, LUAT, thuLuot } from "@/lib/gioi-han/tan-suat";
import { chuanHoaSdt } from "@/lib/sdt";

export type KetQuaTraCuu = { ok: true; token: string } | { ok: false; loi: string };

/**
 * Tra cứu đơn bằng Mã đơn + SĐT (mục 5.5). Khi bật giới hạn: theo IP và theo SĐT (mục 17.5),
 * để không dò được Mã đơn của một SĐT. Mọi lần tra cứu hợp lệ về hình thức đều tính một lượt.
 */
export async function traCuu(
  db: Db,
  vao: { maDon: string; sdt: string },
  ngu: { bayGio: Date; ip: string | null; gioiHan: boolean },
): Promise<KetQuaTraCuu> {
  const maDon = vao.maDon.trim().toUpperCase();
  const sdt = chuanHoaSdt(vao.sdt);
  if (!/^DS[A-Z0-9]{6}$/.test(maDon) || !sdt) return { ok: false, loi: "Vui lòng nhập đúng Mã đơn (DS + 6 ký tự) và số điện thoại." };

  if (ngu.gioiHan) {
    const kq = await thuLuot(
      db,
      [
        { khoa: `tra-cuu-sdt:${sdt}`, luat: LUAT.traCuuSdt },
        ...(ngu.ip ? [{ khoa: `tra-cuu-ip:${ngu.ip}`, luat: LUAT.traCuuIp }] : []),
      ],
      ngu.bayGio,
    );
    if (!kq.ok) return { ok: false, loi: `Bạn đã tra cứu nhiều lần. Vui lòng thử lại sau ${dinhDangCho(kq.thuLaiSauGiay)}.` };
  }

  const [don] = await db
    .select({ token: donHang.token })
    .from(donHang)
    .where(and(eq(donHang.maDon, maDon), eq(donHang.sdt, sdt)));
  // Cùng một thông báo cho mọi trường hợp không khớp, để không dò được Mã đơn.
  if (!don) return { ok: false, loi: "Không tìm thấy đơn khớp Mã đơn và số điện thoại này." };
  return { ok: true, token: don.token };
}
