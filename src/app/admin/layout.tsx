import type { Metadata } from "next";
import { Toaster } from "@/components/ui/sonner";

export const metadata: Metadata = { title: { default: "Quản trị", template: "%s | Quản trị" }, robots: { index: false, follow: false } };

/** Admin dùng theme shadcn mặc định, không theo phong cách C (mục 12). */
export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <div className="flex min-h-full flex-1 flex-col bg-background font-sans text-foreground">
      {children}
      <Toaster richColors position="top-center" />
    </div>
  );
}
