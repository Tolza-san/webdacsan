import { NhanNho } from "@/components/cua-hang/nhan-nho";
import { NavTaiKhoan } from "@/components/cua-hang/tai-khoan/nav-tai-khoan";

/**
 * Khung khu Tài khoản khách (mục 8). Layout không kiểm tra phiên (render song song với trang):
 * mỗi trang tự gọi yeuCauKhachDaDongY trong <Suspense>.
 */
export default function KhuTaiKhoan({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto max-w-5xl px-4 py-8 md:py-14">
      <NhanNho>Tài khoản của bạn</NhanNho>
      <div className="mt-4 grid gap-8 md:grid-cols-[12rem_1fr]">
        <aside className="border-b border-stone-200 pb-3 md:border-b-0 md:pb-0">
          <NavTaiKhoan />
        </aside>
        <div className="min-w-0">{children}</div>
      </div>
    </div>
  );
}
