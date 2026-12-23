"use server";

import { revalidatePath } from "next/cache";
import { getDb } from "@/db";
import { anDanhKhach, type KetQuaAnDanh } from "@/lib/du-lieu/an-danh";
import { yeuCauAdmin } from "@/lib/quyen";

/** Ẩn danh hoá theo yêu cầu xoá dữ liệu của khách (mục 10.5). Admin gõ lại email để xác nhận. */
export async function anDanhHoaKhach(email: string, xacNhan: string): Promise<KetQuaAnDanh> {
  const nd = await yeuCauAdmin();
  const kq = await anDanhKhach(getDb(), email, xacNhan, new Date());
  if (kq.ok) {
    // Không log email: chính là dữ liệu vừa được xoá.
    console.info(JSON.stringify({ su_kien: "an_danh_hoa", nguoiLam: nd.id, daAnDanh: kq.daAnDanh, choKetThuc: kq.choKetThuc, daXoaTaiKhoan: kq.daXoaTaiKhoan, hoiThoaiDaXoa: kq.hoiThoaiDaXoa }));
    revalidatePath("/admin/khach-hang");
  }
  return kq;
}
