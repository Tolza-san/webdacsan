import { eq } from "drizzle-orm";
import QRCode from "qrcode";
import { getDb } from "@/db";
import { donHang } from "@/db/schema";
import { taoChuoiVietQr } from "@/lib/thanh-toan/vietqr";

/**
 * Ảnh QR VietQR của đơn: `/api/qr/<token>.png` (mục 6.1). Sinh từ bản sao tài khoản nhận tiền
 * trên đơn. Chỉ có khi đơn VietQR còn chờ thanh toán. Dùng ảnh thật (không data URI) vì Gmail chặn.
 */
export async function GET(_req: Request, { params }: RouteContext<"/api/qr/[tep]">) {
  const token = (await params).tep.replace(/\.png$/, "");
  if (!/^[A-Za-z0-9_-]{20,100}$/.test(token)) return new Response("Not Found", { status: 404 });
  const [don] = await getDb().select().from(donHang).where(eq(donHang.token, token));
  if (!don || don.phuongThuc !== "vietqr" || !don.taiKhoanNhan || don.trangThaiDon === "da_huy" || don.trangThaiThanhToan !== "chua_thanh_toan") {
    return new Response("Not Found", { status: 404 });
  }
  const chuoi = taoChuoiVietQr({ bin: don.taiKhoanNhan.bin, soTaiKhoan: don.taiKhoanNhan.soTaiKhoan, soTien: don.tongTien, noiDung: don.maDon });
  const png = await QRCode.toBuffer(chuoi, { type: "png", errorCorrectionLevel: "M", margin: 2, width: 480 });
  return new Response(new Uint8Array(png), {
    headers: { "Content-Type": "image/png", "Cache-Control": "private, max-age=3600", "Referrer-Policy": "no-referrer" },
  });
}
