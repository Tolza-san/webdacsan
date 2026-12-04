import { notFound } from "next/navigation";
import { devToolsEnabled, getEnv } from "@/lib/env";

/**
 * Công cụ dev (mục 15). Lớp chặn thứ hai sau src/proxy.ts: production thì 404.
 * [P1, bước 5] Yêu cầu đăng nhập admin khi đã có Better Auth.
 */
export default function DevLayout({ children }: LayoutProps<"/dev">) {
  if (!devToolsEnabled(getEnv())) notFound();
  return <div className="mx-auto w-full max-w-5xl p-6 font-sans">{children}</div>;
}
