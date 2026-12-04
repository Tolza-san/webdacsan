import Link from "next/link";
import { yeuCauAdmin } from "@/lib/quyen";

/** Tổng quan: đầy đủ ở bước 10 (Việc cần xử lý, sắp hết hàng, Doanh thu). */
export default async function TongQuan() {
  await yeuCauAdmin();
  return (
    <div>
      <h1 className="text-2xl font-semibold">Tổng quan</h1>
      <p className="mt-2 text-muted-foreground">
        Bắt đầu từ <Link href="/admin/don-hang" className="underline">Đơn hàng</Link>.
      </p>
    </div>
  );
}
