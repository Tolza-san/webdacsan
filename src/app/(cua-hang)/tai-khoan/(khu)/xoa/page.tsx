import type { Metadata } from "next";
import { Suspense } from "react";
import { XoaTaiKhoan } from "@/components/cua-hang/tai-khoan/xoa-tai-khoan";
import { yeuCauKhachDaDongY } from "@/lib/tai-khoan/phien";

export const metadata: Metadata = { title: "Xoá tài khoản" };

/** Khách tự xoá tài khoản, xác nhận bằng mã qua email (mục 8). */
export default function TrangXoaTaiKhoan() {
  return (
    <>
      <h1 className="font-heading text-3xl">Xoá tài khoản</h1>
      <div className="mt-4 max-w-xl space-y-2 text-sm text-stone-700">
        <p>Khi xoá tài khoản:</p>
        <ul className="list-disc space-y-1 pl-5">
          <li>Tài khoản, sổ địa chỉ và tin nhắn với Cửa hàng của bạn bị xoá hẳn, không khôi phục được.</li>
          <li>Các đơn hàng cũ vẫn được giữ (để giao hàng, đổi trả và đối soát) nhưng không còn gắn với tài khoản. Bạn vẫn tra cứu được bằng Mã đơn và số điện thoại.</li>
          <li>Bạn có thể đăng nhập lại bằng email này bất cứ lúc nào; khi đó một tài khoản mới sẽ được tạo.</li>
        </ul>
        <p>Để xác nhận, chúng tôi sẽ gửi một mã 6 số tới email của bạn.</p>
      </div>
      <Suspense fallback={<div className="mt-6 h-12" />}>
        <NoiDung />
      </Suspense>
    </>
  );
}

async function NoiDung() {
  const nd = await yeuCauKhachDaDongY("/tai-khoan/xoa");
  return <XoaTaiKhoan email={nd.email} />;
}
