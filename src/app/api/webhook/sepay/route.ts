import { revalidateTag } from "next/cache";
import { after, NextResponse, type NextRequest } from "next/server";
import { getDb } from "@/db";
import { TAG } from "@/lib/doc-du-lieu";
import { getEnv } from "@/lib/env";
import { taoSePay } from "@/lib/thanh-toan/sepay";
import { xuLyGiaoDich } from "@/lib/thanh-toan/xu-ly-giao-dich";
import { notify, notifyChuaKhop } from "@/lib/thong-bao/notify";

/**
 * Webhook SePay (mục 6.2). SePay coi là thành công khi nhận HTTP 200 + `{"success": true}` trong 30 giây;
 * giao dịch trùng vẫn trả thành công để SePay không gửi lại.
 */
export async function POST(req: NextRequest) {
  const env = getEnv();
  const sepay = taoSePay(env.SEPAY_WEBHOOK_KEY);
  if (!sepay.xacThuc(req.headers)) return NextResponse.json({ success: false }, { status: 401 });

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ success: false, loi: "JSON không hợp lệ" }, { status: 400 });
  }
  const gd = sepay.chuanHoa(body);
  if (!gd) return NextResponse.json({ success: false, loi: "Sai định dạng" }, { status: 400 });
  if (!gd.laTienVao) return NextResponse.json({ success: true }); // tiền ra: không xử lý

  const db = getDb();
  const kq = await xuLyGiaoDich(db, gd, new Date());
  console.info(JSON.stringify({ su_kien: "webhook_sepay", id: gd.id, soTien: gd.soTien, ketQua: kq.ketQua, donId: kq.donId }));

  if (kq.donHuyQuaHan.length > 0) revalidateTag(TAG.danhMucHang, "max");
  after(async () => {
    for (const id of kq.donHuyQuaHan) await notify("huy_qua_han", id, { db, env });
    if (kq.ketQua === "tu_xac_nhan" && kq.donId) await notify("nhan_tien_tu_dong", kq.donId, { db, env, soTienNhan: gd.soTien });
    if (kq.ketQua === "can_kiem_tra" && kq.donId) await notify("can_kiem_tra", kq.donId, { db, env, soTienNhan: gd.soTien });
    if (kq.ketQua === "chua_khop") await notifyChuaKhop(db, env, gd);
  });
  return NextResponse.json({ success: true });
}
