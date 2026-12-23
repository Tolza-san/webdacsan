import { cookies } from "next/headers";
import { after, NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { getDb } from "@/db";
import { layCauHinh } from "@/lib/doc-du-lieu";
import { getEnv } from "@/lib/env";
import { gioiHanBat } from "@/lib/gioi-han/tan-suat";
import { COOKIE_HOI_THOAI, docTin, guiTinKhach, luuLienHe } from "@/lib/hoi-thoai/hoi-thoai";
import { layNguoiDung } from "@/lib/quyen";
import { notifyHoiThoai } from "@/lib/thong-bao/notify";
import { ipTinCay } from "@/lib/tai-khoan/duong-dan";

/**
 * Hội thoại của khách (ticket 20). GET: khung chat hỏi định kỳ tin mới (`?sau=<id tin cuối đã có>`).
 * POST: gửi tin hoặc lưu liên hệ. Dùng route handler thay vì server action vì server action chạy
 * nối tiếp nhau: hỏi định kỳ sẽ làm các thao tác khác trên trang phải chờ.
 */

const KHONG_LUU = { "Cache-Control": "no-store" };
const tat = () => NextResponse.json({ bat: false }, { headers: KHONG_LUU });

export async function GET(req: NextRequest) {
  if (!(await layCauHinh()).batChat) return tat();
  const sau = Number(req.nextUrl.searchParams.get("sau") ?? 0);
  const ma = (await cookies()).get(COOKIE_HOI_THOAI)?.value ?? null;
  const nd = await layNguoiDung();
  const kq = await docTin(getDb(), ma, nd?.id ?? null, Number.isSafeInteger(sau) && sau > 0 ? sau : 0);
  return NextResponse.json({ bat: true, ...kq }, { headers: KHONG_LUU });
}

const yeuCau = z.discriminatedUnion("loai", [
  z.object({ loai: z.literal("tin"), noiDung: z.unknown() }),
  z.object({ loai: z.literal("lien_he"), lienHe: z.unknown() }),
]);

export async function POST(req: NextRequest) {
  // Chặn gửi chéo trang: Origin (nếu có) phải trùng host.
  const origin = req.headers.get("origin");
  if (origin && (!URL.canParse(origin) || new URL(origin).host !== req.headers.get("host"))) {
    return NextResponse.json({ loi: "Nguồn yêu cầu không hợp lệ." }, { status: 403 });
  }
  if (Number(req.headers.get("content-length") ?? 0) > 16 * 1024) {
    return NextResponse.json({ loi: "Tin nhắn quá dài." }, { status: 413 });
  }
  if (!(await layCauHinh()).batChat) return NextResponse.json({ loi: "Cửa hàng đang tắt nhắn tin." }, { status: 403 });

  let vao: z.infer<typeof yeuCau>;
  try {
    vao = yeuCau.parse(await req.json());
  } catch {
    return NextResponse.json({ loi: "Dữ liệu gửi lên không hợp lệ." }, { status: 400 });
  }

  const kho = await cookies();
  const ma = kho.get(COOKIE_HOI_THOAI)?.value ?? null;
  const userId = (await layNguoiDung())?.id ?? null;
  const db = getDb();

  if (vao.loai === "lien_he") {
    const kq = await luuLienHe(db, { ma, lienHe: vao.lienHe }, userId);
    return NextResponse.json(kq, { status: kq.ok ? 200 : 400 });
  }

  const env = getEnv();
  const kq = await guiTinKhach(db, { ma, noiDung: vao.noiDung }, {
    bayGio: new Date(),
    ip: ipTinCay(req.headers),
    gioiHan: gioiHanBat(env),
    userId,
  });
  if (!kq.ok) return NextResponse.json(kq, { status: 400 });
  if (kq.canBao) after(() => notifyHoiThoai(db, env, kq.hoiThoaiId));
  if (kq.maMoi) {
    kho.set(COOKIE_HOI_THOAI, kq.maMoi, {
      httpOnly: true,
      sameSite: "lax",
      secure: req.nextUrl.protocol === "https:",
      path: "/",
      maxAge: 365 * 24 * 60 * 60,
    });
  }
  return NextResponse.json({ ok: true, tin: kq.tin });
}
