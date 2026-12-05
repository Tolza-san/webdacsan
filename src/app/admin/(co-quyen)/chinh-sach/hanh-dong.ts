"use server";

import { updateTag } from "next/cache";
import { getDb } from "@/db";
import { TAG } from "@/lib/doc-du-lieu";
import { xuatBanPhienBan, type KetQuaXuatBan } from "@/lib/quan-tri/chinh-sach";
import { yeuCauAdmin } from "@/lib/quyen";

/** Xuất bản phiên bản chính sách mới. Kiểm tra trang/nội dung nằm trong `xuatBanPhienBan`. */
export async function xuatBanChinhSach(trang: unknown, noiDung: unknown): Promise<KetQuaXuatBan> {
  const nd = await yeuCauAdmin();
  const kq = await xuatBanPhienBan(getDb(), trang, noiDung, new Date());
  if (kq.ok) {
    // Trang công khai (hiện hành và theo phiên bản) đều cache theo tag này: xoá để hiện bản mới ngay.
    updateTag(TAG.chinhSach);
    console.info(JSON.stringify({ su_kien: "xuat_ban_chinh_sach", trang, soPhienBan: kq.soPhienBan, nguoiLam: nd.id }));
  }
  return kq;
}
