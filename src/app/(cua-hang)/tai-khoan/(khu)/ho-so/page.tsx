import type { Metadata } from "next";
import { Suspense } from "react";
import { eq } from "drizzle-orm";
import { CongTacKhuyenMai } from "@/components/cua-hang/tai-khoan/cong-tac-khuyen-mai";
import { FormHoSo } from "@/components/cua-hang/tai-khoan/form-ho-so";
import { getDb } from "@/db";
import { user } from "@/db/schema";
import { yeuCauKhachDaDongY } from "@/lib/tai-khoan/phien";

export const metadata: Metadata = { title: "Hồ sơ" };

/** Hồ sơ: họ tên, SĐT (không đổi được email); bật/tắt nhận khuyến mãi (mục 8). */
export default function TrangHoSo() {
  return (
    <>
      <h1 className="font-heading text-3xl">Hồ sơ</h1>
      <Suspense fallback={<p className="mt-6 text-sm text-stone-600">Đang tải…</p>}>
        <NoiDung />
      </Suspense>
    </>
  );
}

async function NoiDung() {
  const nd = await yeuCauKhachDaDongY("/tai-khoan/ho-so");
  const [u] = await getDb().select({ nhanKhuyenMai: user.nhanKhuyenMai }).from(user).where(eq(user.id, nd.id));
  return (
    <>
      <FormHoSo email={nd.email} hoTen={nd.hoTen ?? ""} sdt={nd.sdt ?? ""} />
      <CongTacKhuyenMai dangBat={u?.nhanKhuyenMai ?? false} />
    </>
  );
}
