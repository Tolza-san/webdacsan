import { NextResponse, type NextRequest } from "next/server";
import { kiemTraTepAnh, KICH_THUOC_TOI_DA } from "@/lib/anh/kiem-tra";
import { luuAnh } from "@/lib/anh/luu";
import { getEnv } from "@/lib/env";
import { tinhTrangAdmin } from "@/lib/quyen";

/**
 * Tải ảnh lên (admin). Dùng route handler thay vì server action vì server action giới hạn 1 MB.
 * Ảnh đã được trình duyệt cắt/nén trước (cạnh dài ≤ 2.000px); ở đây chỉ kiểm tra lại và lưu.
 */
export async function POST(req: NextRequest) {
  const tt = await tinhTrangAdmin();
  if (tt.loai === "chua_dang_nhap") return NextResponse.json({ loi: "Chưa đăng nhập." }, { status: 401 });
  if (tt.loai !== "ok") return NextResponse.json({ loi: "Không có quyền (hoặc chưa xác minh 2 bước)." }, { status: 403 });

  // Chặn gửi chéo trang: Origin (nếu có) phải trùng host.
  const origin = req.headers.get("origin");
  if (origin && new URL(origin).host !== req.headers.get("host")) {
    return NextResponse.json({ loi: "Nguồn yêu cầu không hợp lệ." }, { status: 403 });
  }
  const doDai = Number(req.headers.get("content-length") ?? 0);
  if (doDai > KICH_THUOC_TOI_DA + 64 * 1024) return NextResponse.json({ loi: "Ảnh lớn hơn 5 MB." }, { status: 413 });

  let tep: FormDataEntryValue | null;
  try {
    tep = (await req.formData()).get("tep");
  } catch {
    return NextResponse.json({ loi: "Dữ liệu gửi lên không hợp lệ." }, { status: 400 });
  }
  if (!(tep instanceof File)) return NextResponse.json({ loi: "Thiếu tệp ảnh." }, { status: 400 });

  const noiDung = new Uint8Array(await tep.arrayBuffer());
  const kt = kiemTraTepAnh(tep.type, noiDung.byteLength, noiDung.subarray(0, 16));
  if (!kt.ok) return NextResponse.json({ loi: kt.loi }, { status: 400 });

  try {
    const url = await luuAnh(noiDung, tep.type, kt.duoi, getEnv());
    console.info(JSON.stringify({ su_kien: "tai_anh", admin: tt.nd.id, url, kichThuoc: noiDung.byteLength }));
    return NextResponse.json({ url });
  } catch (e) {
    console.error(JSON.stringify({ su_kien: "tai_anh_loi", loi: String(e) }));
    return NextResponse.json({ loi: "Không lưu được ảnh." }, { status: 500 });
  }
}
