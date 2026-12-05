import { desc } from "drizzle-orm";
import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { getDb } from "@/db";
import { logThongBao } from "@/db/schema";
import { yeuCauAdmin } from "@/lib/quyen";

export const metadata: Metadata = { title: "Hộp thư dev", robots: { index: false } };

/** Hộp thư dev: email (HTML) và tin Telegram lưu trong log thông báo thay vì gửi thật (mục 15.2). */
export default function HopThuDev() {
  return (
    <>
      <h1 className="text-2xl font-semibold">Hộp thư dev</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        50 thông báo gần nhất. Ngoài production, thông báo chỉ được lưu ở đây (trừ khi đặt DEV_SEND_REAL=1).
      </p>
      <Suspense fallback={<p className="mt-6">Đang tải…</p>}>
        <DanhSach />
      </Suspense>
    </>
  );
}

async function DanhSach() {
  await connection(); // luôn đọc mới, không prerender
  await yeuCauAdmin();
  const thu = await getDb().select().from(logThongBao).orderBy(desc(logThongBao.id)).limit(50);
  if (thu.length === 0) return <p className="mt-6">Chưa có thông báo nào. Hãy đặt thử một đơn.</p>;
  return (
    <ul className="mt-6 space-y-4">
      {thu.map((t) => (
        <li key={t.id} className="rounded-lg border">
          <details>
            <summary className="flex cursor-pointer flex-wrap items-baseline gap-x-3 p-3">
              <span className="rounded bg-muted px-2 py-0.5 text-xs uppercase">{t.kenh}</span>
              <span className="font-medium">{t.tieuDe ?? t.noiDung.replace(/<[^>]+>/g, "")}</span>
              <span className="text-xs text-muted-foreground">
                → {t.nguoiNhan} · {t.suKien} · {t.trangThai} · {t.taoLuc.toISOString()}
              </span>
            </summary>
            <div className="border-t p-3">
              {t.kenh === "email" ? (
                // Sandbox rỗng: không chạy script, không cho email truy cập trang dev.
                <iframe title={t.tieuDe ?? "email"} srcDoc={t.noiDung} sandbox="" className="h-[700px] w-full bg-white" />
              ) : (
                <pre className="text-sm whitespace-pre-wrap">{t.noiDung}</pre>
              )}
              {t.loi && <p className="mt-2 text-sm text-red-700">Lỗi: {t.loi}</p>}
            </div>
          </details>
        </li>
      ))}
    </ul>
  );
}
