"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

/** Tải lại dữ liệu trang mỗi `giay` giây khi tab đang hiện (Hội thoại: thấy tin mới không cần bấm tải lại). */
export function TuLamMoi({ giay }: { giay: number }) {
  const router = useRouter();
  useEffect(() => {
    const hen = setInterval(() => {
      if (document.visibilityState === "visible") router.refresh();
    }, giay * 1_000);
    return () => clearInterval(hen);
  }, [router, giay]);
  return null;
}
