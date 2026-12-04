"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import ReactMarkdown from "react-markdown";
import { toast } from "sonner";
import { luuDiaDanhHanhDong, xoaDiaDanhHanhDong } from "@/app/admin/(co-quyen)/dia-danh/hanh-dong";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import type { Mien } from "@/lib/dia-gioi";
import { TI_LE } from "@/lib/anh/khung-cat";
import type { DiaDanhDauVao } from "@/lib/quan-tri/dau-vao";
import { taoSlug } from "@/lib/slug";
import { NutTaiAnh } from "./nut-tai-anh";
import { KhoiForm, LOP_SELECT, Truong } from "./truong";

const MIEN: { v: Mien; chu: string }[] = [
  { v: "bac", chu: "Miền Bắc" },
  { v: "trung", chu: "Miền Trung" },
  { v: "nam", chu: "Miền Nam" },
];

/** Form Địa danh (mục 12): ảnh bìa 16:9, giới thiệu Markdown có xem trước. */
export function FormDiaDanh({ id, giaTriDau, soDacSan }: { id: number | null; giaTriDau: DiaDanhDauVao; soDacSan: number }) {
  const router = useRouter();
  const [dangLuu, batDauLuu] = useTransition();
  const [f, setF] = useState(giaTriDau);
  const [slugTuDong, setSlugTuDong] = useState(id === null);
  const [loi, setLoi] = useState<string | null>(null);

  function luu(e: React.FormEvent) {
    e.preventDefault();
    setLoi(null);
    batDauLuu(async () => {
      const kq = await luuDiaDanhHanhDong(id, { ...f, seoTitle: f.seoTitle || null, seoDesc: f.seoDesc || null });
      if (!kq.ok) {
        setLoi(kq.loi);
        toast.error(kq.loi);
        return;
      }
      toast.success("Đã lưu Địa danh.");
      if (id === null) router.push(`/admin/dia-danh/${kq.id}`);
    });
  }

  function xoa() {
    if (id === null || !confirm(`Xoá Địa danh "${f.ten}"?`)) return;
    batDauLuu(async () => {
      const kq = await xoaDiaDanhHanhDong(id);
      if (!kq.ok) return void toast.error(kq.loi);
      toast.success("Đã xoá Địa danh.");
      router.push("/admin/dia-danh");
    });
  }

  return (
    <form onSubmit={luu} className="max-w-4xl space-y-6">
      <KhoiForm tieuDe="Thông tin chung">
        <div className="grid gap-4 md:grid-cols-3">
          <Truong id="ten" nhan="Tên" batBuoc goiY="Theo cách người mua quen gọi, ví dụ Phú Quốc">
            <Input
              id="ten"
              value={f.ten}
              required
              maxLength={80}
              onChange={(e) => setF({ ...f, ten: e.target.value, slug: slugTuDong ? taoSlug(e.target.value) : f.slug })}
            />
          </Truong>
          <Truong id="slug" nhan="Slug" batBuoc goiY={id !== null ? "Đổi slug thì slug cũ được lưu để chuyển hướng." : `/dia-danh/${f.slug || "…"}`}>
            <Input
              id="slug"
              value={f.slug}
              required
              maxLength={80}
              onChange={(e) => {
                setF({ ...f, slug: e.target.value });
                setSlugTuDong(false);
              }}
            />
          </Truong>
          <Truong id="mien" nhan="Miền" batBuoc>
            <select id="mien" className={LOP_SELECT} value={f.mien} onChange={(e) => setF({ ...f, mien: e.target.value as Mien })}>
              {MIEN.map((m) => (
                <option key={m.v} value={m.v}>
                  {m.chu}
                </option>
              ))}
            </select>
          </Truong>
        </div>
        <Truong id="mo-ta-ngan" nhan="Mô tả ngắn" batBuoc goiY="Một câu, hiện ở trang tổng hợp Địa danh.">
          <Input id="mo-ta-ngan" value={f.moTaNgan} required maxLength={300} onChange={(e) => setF({ ...f, moTaNgan: e.target.value })} />
        </Truong>
      </KhoiForm>

      <KhoiForm tieuDe="Ảnh bìa" moTa="Tỉ lệ 16:9, tự cắt giữa và nén trước khi tải lên (cạnh dài tối đa 2.000px).">
        {f.anhBia ? (
          <div className="relative aspect-video w-full max-w-md overflow-hidden rounded-lg bg-muted">
            <Image src={f.anhBia} alt={`Ảnh bìa ${f.ten}`} fill sizes="28rem" unoptimized className="object-cover" />
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">Chưa có ảnh bìa.</p>
        )}
        <NutTaiAnh tiLe={TI_LE.bia} chu={f.anhBia ? "Đổi ảnh bìa" : "Tải ảnh bìa"} onTaiXong={([url]) => setF({ ...f, anhBia: url })} />
      </KhoiForm>

      <KhoiForm tieuDe="Giới thiệu" moTa="Markdown cơ bản: **đậm**, *nghiêng*, ## tiêu đề, - danh sách, [liên kết](https://…).">
        <Tabs defaultValue="soan">
          <TabsList>
            <TabsTrigger value="soan">Soạn</TabsTrigger>
            <TabsTrigger value="xem">Xem trước</TabsTrigger>
          </TabsList>
          <TabsContent value="soan">
            <Textarea aria-label="Giới thiệu (Markdown)" rows={10} value={f.gioiThieu} maxLength={10_000} onChange={(e) => setF({ ...f, gioiThieu: e.target.value })} />
          </TabsContent>
          <TabsContent value="xem">
            <div className="min-h-40 space-y-3 rounded-lg border p-4 text-sm leading-relaxed [&_a]:underline [&_h2]:text-lg [&_h2]:font-semibold [&_h3]:font-semibold [&_li]:ml-5 [&_ol]:list-decimal [&_ul]:list-disc">
              {f.gioiThieu.trim() ? <ReactMarkdown>{f.gioiThieu}</ReactMarkdown> : <p className="text-muted-foreground">Chưa có nội dung.</p>}
            </div>
          </TabsContent>
        </Tabs>
      </KhoiForm>

      <KhoiForm tieuDe="SEO" moTa="Để trống thì dùng tên và giới thiệu.">
        <Truong id="seo-title" nhan="Tiêu đề SEO">
          <Input id="seo-title" value={f.seoTitle ?? ""} maxLength={120} onChange={(e) => setF({ ...f, seoTitle: e.target.value })} />
        </Truong>
        <Truong id="seo-desc" nhan="Mô tả SEO">
          <Textarea id="seo-desc" rows={2} value={f.seoDesc ?? ""} maxLength={300} onChange={(e) => setF({ ...f, seoDesc: e.target.value })} />
        </Truong>
      </KhoiForm>

      {loi && (
        <Alert variant="destructive" aria-live="polite">
          <AlertDescription>{loi}</AlertDescription>
        </Alert>
      )}
      <div className="flex flex-wrap items-center gap-2">
        <Button type="submit" disabled={dangLuu}>
          {dangLuu ? "Đang lưu…" : id === null ? "Tạo Địa danh" : "Lưu"}
        </Button>
        {id !== null &&
          (soDacSan === 0 ? (
            <Button type="button" variant="destructive" disabled={dangLuu} onClick={xoa}>
              Xoá
            </Button>
          ) : (
            <span className="text-xs text-muted-foreground">Còn {soDacSan} Đặc sản (kể cả Ẩn): không xoá được.</span>
          ))}
      </div>
    </form>
  );
}
