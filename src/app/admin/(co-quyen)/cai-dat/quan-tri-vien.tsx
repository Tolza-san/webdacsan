"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { QuanTriVien } from "@/lib/quan-tri/quan-tri-vien";
import { goAdmin, themAdmin } from "./hanh-dong";

/** Thêm hoặc gỡ quản trị viên (mục 8). */
export function TabQuanTriVien({ ds, toiId }: { ds: QuanTriVien[]; toiId: string }) {
  const [email, setEmail] = useState("");
  const [dangXuLy, batDau] = useTransition();
  return (
    <Card>
      <CardHeader>
        <CardTitle>Quản trị viên</CardTitle>
        <CardDescription>Người được thêm đăng nhập ở /admin/dang-nhap bằng mã qua email. Gỡ quyền thì người đó bị đăng xuất ngay.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <ul className="divide-y rounded-md border">
          {ds.map((q) => (
            <li key={q.id} className="flex items-center justify-between gap-3 p-3 text-sm">
              <span className="min-w-0 truncate">
                {q.email}
                {q.id === toiId && <span className="text-muted-foreground"> (bạn)</span>}
              </span>
              <span className="flex shrink-0 items-center gap-2">
                <Badge variant={q.haiBuoc ? "secondary" : "outline"}>{q.haiBuoc ? "Đã bật 2 bước" : "Chưa bật 2 bước"}</Badge>
                {q.id !== toiId && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={dangXuLy}
                    onClick={() => {
                      if (!confirm(`Gỡ quyền quản trị của ${q.email}?`)) return;
                      batDau(async () => {
                        const kq = await goAdmin(q.id);
                        if (kq.ok) toast.success(`Đã gỡ quyền ${q.email}.`);
                        else toast.error(kq.loi);
                      });
                    }}
                  >
                    Gỡ quyền
                  </Button>
                )}
              </span>
            </li>
          ))}
        </ul>
        <form
          className="flex items-end gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            batDau(async () => {
              const kq = await themAdmin(email);
              if (kq.ok) {
                toast.success(`Đã thêm ${email.trim()}.`);
                setEmail("");
              } else toast.error(kq.loi);
            });
          }}
        >
          <div className="flex-1 space-y-1.5">
            <Label htmlFor="email-admin-moi">Thêm quản trị viên</Label>
            <Input id="email-admin-moi" type="email" required placeholder="email@…" value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          <Button type="submit" disabled={dangXuLy}>
            Thêm
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
