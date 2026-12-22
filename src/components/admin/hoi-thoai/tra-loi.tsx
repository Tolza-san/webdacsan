"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { danhDauDaXemHanhDong, traLoiHanhDong } from "@/app/admin/(co-quyen)/hoi-thoai/hanh-dong";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

/** Admin đang mở Hội thoại: báo đã xem tới tin khách mới nhất đang hiện (khách thấy "Đã xem"). */
export function DanhDauDaXem({ id, denId }: { id: number; denId: number }) {
  useEffect(() => {
    if (document.visibilityState === "visible") void danhDauDaXemHanhDong(id, denId);
  }, [id, denId]);
  return null;
}

/** Trang tự làm mới: báo cho trình đọc màn hình khi số tin của khách tăng. */
export function ThongBaoTinMoi({ soTinKhach }: { soTinKhach: number }) {
  const [truoc, setTruoc] = useState(soTinKhach);
  const [chu, setChu] = useState("");
  if (soTinKhach !== truoc) {
    setTruoc(soTinKhach);
    if (soTinKhach > truoc) setChu(`Có ${soTinKhach - truoc} tin mới từ khách.`);
  }
  return (
    <p role="status" className="sr-only">
      {chu}
    </p>
  );
}

export function FormTraLoi({ id }: { id: number }) {
  const router = useRouter();
  const [chu, setChu] = useState("");
  const [loi, setLoi] = useState<string | null>(null);
  const [dangGui, batDau] = useTransition();

  function gui(e: React.FormEvent) {
    e.preventDefault();
    batDau(async () => {
      const kq = await traLoiHanhDong(id, chu);
      if (!kq.ok) return setLoi(kq.loi);
      setLoi(null);
      setChu("");
      router.refresh();
    });
  }

  return (
    <form onSubmit={gui} className="mt-6 grid max-w-2xl gap-2">
      <Label htmlFor="tra-loi">Trả lời</Label>
      <Textarea
        id="tra-loi"
        value={chu}
        onChange={(e) => setChu(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) e.currentTarget.form?.requestSubmit();
        }}
        maxLength={1_000}
        rows={3}
        aria-describedby="tra-loi-goi-y"
      />
      <p id="tra-loi-goi-y" className="text-xs text-muted-foreground">
        Ctrl+Enter để gửi. Tối đa 1.000 ký tự.
      </p>
      {loi && (
        <p role="alert" className="text-sm text-destructive">
          {loi}
        </p>
      )}
      <div>
        <Button type="submit" disabled={dangGui || !chu.trim()}>
          {dangGui ? "Đang gửi…" : "Gửi trả lời"}
        </Button>
      </div>
    </form>
  );
}
