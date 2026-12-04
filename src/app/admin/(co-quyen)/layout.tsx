import Link from "next/link";
import { Suspense } from "react";
import { MenuAdmin } from "@/components/admin/menu-admin";
import { yeuCauAdmin } from "@/lib/quyen";

/** Vùng cần quyền admin: menu bên trái (máy tính), menu trên cùng (điện thoại). */
export default function VungAdmin({ children }: LayoutProps<"/admin">) {
  return (
    <Suspense fallback={<p className="p-6 text-muted-foreground">Đang kiểm tra đăng nhập…</p>}>
      <KhungAdmin>{children}</KhungAdmin>
    </Suspense>
  );
}

async function KhungAdmin({ children }: { children: React.ReactNode }) {
  const nd = await yeuCauAdmin();
  return (
    <div className="flex min-h-dvh flex-col md:flex-row">
      <aside className="border-b bg-muted/40 md:w-56 md:shrink-0 md:border-r md:border-b-0">
        <div className="flex items-center justify-between p-4 md:block">
          <Link href="/admin" className="font-semibold">
            Quản trị
          </Link>
          <p className="truncate text-xs text-muted-foreground md:mt-1">{nd.email}</p>
        </div>
        <MenuAdmin />
      </aside>
      <main className="min-w-0 flex-1 p-4 md:p-8">{children}</main>
    </div>
  );
}
