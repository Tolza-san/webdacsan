import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Đã xoá tài khoản" };

/** Sau khi xoá Tài khoản khách (mục 8). Trang tĩnh: phiên đã bị xoá. */
export default function TrangDaXoa() {
  return (
    <div className="mx-auto max-w-xl px-4 py-16 text-center md:py-24">
      <h1 className="font-heading text-3xl md:text-4xl">Tài khoản của bạn đã được xoá</h1>
      <p className="mt-4 text-stone-700">
        Chúng tôi đã xoá tài khoản và sổ địa chỉ của bạn. Các đơn hàng cũ vẫn được giữ để giao và đối soát; bạn vẫn tra cứu được bằng Mã đơn và số điện thoại.
      </p>
      <Link href="/" className="mt-8 inline-block bg-son-mai px-7 py-3 text-[#f1e3c6]">
        Về trang chủ
      </Link>
    </div>
  );
}
