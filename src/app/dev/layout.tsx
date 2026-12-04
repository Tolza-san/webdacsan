import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Toaster } from "@/components/ui/sonner";
import { devToolsEnabled, getEnv } from "@/lib/env";
import { yeuCauAdmin } from "@/lib/quyen";

/**
 * Công cụ dev (mục 15). Lớp chặn thứ hai sau src/proxy.ts: production thì 404.
 * Mọi công cụ dev đều yêu cầu đăng nhập admin (mục 15.1).
 */
export default function DevLayout({ children }: LayoutProps<"/dev">) {
  if (!devToolsEnabled(getEnv())) notFound();
  return (
    <div className="mx-auto w-full max-w-5xl p-6 font-sans">
      <Suspense fallback={<p>Đang kiểm tra đăng nhập…</p>}>
        <CanAdmin>{children}</CanAdmin>
      </Suspense>
      <Toaster richColors position="top-center" />
    </div>
  );
}

async function CanAdmin({ children }: { children: React.ReactNode }) {
  await yeuCauAdmin();
  return children;
}
