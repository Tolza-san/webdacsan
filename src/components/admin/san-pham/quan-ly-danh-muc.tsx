"use client";

import { ArrowDownIcon, ArrowUpIcon } from "lucide-react";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { doiThuTuDanhMucHanhDong, luuDanhMucHanhDong, xoaDanhMucHanhDong } from "@/app/admin/(co-quyen)/danh-muc/hanh-dong";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { taoSlug } from "@/lib/slug";

export type DongDanhMuc = {
  id: number;
  ten: string;
  slug: string;
  seoTitle: string | null;
  seoDesc: string | null;
  soDacSan: number;
};

type Nhap = { ten: string; slug: string; seoTitle: string; seoDesc: string };

/**
 * Danh mục: tạo, sửa, xoá ngay trong bảng; thứ tự đổi bằng nút lên/xuống (kéo thả: P2).
 * Còn Đặc sản thì nút Xoá bị khoá (server cũng chặn).
 */
export function QuanLyDanhMuc({ ds }: { ds: DongDanhMuc[] }) {
  const [dangGui, batDau] = useTransition();
  const [dangSua, setDangSua] = useState<number | "moi" | null>(null);
  const [nhap, setNhap] = useState<Nhap>({ ten: "", slug: "", seoTitle: "", seoDesc: "" });
  const [slugTuDong, setSlugTuDong] = useState(true);

  function moSua(d: DongDanhMuc | null) {
    setDangSua(d ? d.id : "moi");
    setSlugTuDong(d === null);
    setNhap(d ? { ten: d.ten, slug: d.slug, seoTitle: d.seoTitle ?? "", seoDesc: d.seoDesc ?? "" } : { ten: "", slug: "", seoTitle: "", seoDesc: "" });
  }

  function luu(e: React.FormEvent) {
    e.preventDefault();
    const id = dangSua === "moi" ? null : dangSua;
    batDau(async () => {
      const kq = await luuDanhMucHanhDong(id, { ...nhap, seoTitle: nhap.seoTitle || null, seoDesc: nhap.seoDesc || null });
      if (!kq.ok) return void toast.error(kq.loi);
      toast.success("Đã lưu Danh mục.");
      setDangSua(null);
    });
  }

  const goi = (tacVu: () => Promise<{ ok: true } | { ok: false; loi: string }>, xong?: string) =>
    batDau(async () => {
      const kq = await tacVu();
      if (!kq.ok) toast.error(kq.loi);
      else if (xong) toast.success(xong);
    });

  const formSua = (
    <form onSubmit={luu} className="grid gap-2 md:grid-cols-[1fr_1fr_auto]">
      <Input
        aria-label="Tên Danh mục"
        placeholder="Tên, ví dụ Mứt và bánh kẹo"
        value={nhap.ten}
        required
        maxLength={80}
        autoFocus
        onChange={(e) => setNhap({ ...nhap, ten: e.target.value, slug: slugTuDong ? taoSlug(e.target.value) : nhap.slug })}
      />
      <Input
        aria-label="Slug"
        placeholder="slug"
        value={nhap.slug}
        required
        maxLength={80}
        onChange={(e) => {
          setNhap({ ...nhap, slug: e.target.value });
          setSlugTuDong(false);
        }}
      />
      <div className="flex gap-2">
        <Button type="submit" disabled={dangGui}>
          Lưu
        </Button>
        <Button type="button" variant="ghost" onClick={() => setDangSua(null)}>
          Huỷ
        </Button>
      </div>
      <Input aria-label="Tiêu đề SEO" placeholder="Tiêu đề SEO (tùy chọn)" value={nhap.seoTitle} maxLength={120} onChange={(e) => setNhap({ ...nhap, seoTitle: e.target.value })} />
      <Input aria-label="Mô tả SEO" placeholder="Mô tả SEO (tùy chọn)" value={nhap.seoDesc} maxLength={300} onChange={(e) => setNhap({ ...nhap, seoDesc: e.target.value })} />
    </form>
  );

  return (
    <div className="max-w-4xl space-y-4">
      {dangSua === "moi" ? (
        <div className="rounded-xl border p-4">{formSua}</div>
      ) : (
        <Button type="button" onClick={() => moSua(null)}>
          Thêm Danh mục
        </Button>
      )}
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-24">Thứ tự</TableHead>
            <TableHead>Tên</TableHead>
            <TableHead>Slug</TableHead>
            <TableHead className="text-right">Đặc sản</TableHead>
            <TableHead className="w-40" />
          </TableRow>
        </TableHeader>
        <TableBody>
          {ds.map((d, i) =>
            dangSua === d.id ? (
              <TableRow key={d.id}>
                <TableCell colSpan={5}>{formSua}</TableCell>
              </TableRow>
            ) : (
              <TableRow key={d.id}>
                <TableCell>
                  <div className="flex gap-0.5">
                    <Button type="button" size="icon-sm" variant="ghost" aria-label={`Đưa ${d.ten} lên`} disabled={i === 0 || dangGui} onClick={() => goi(() => doiThuTuDanhMucHanhDong(d.id, "len"))}>
                      <ArrowUpIcon />
                    </Button>
                    <Button type="button" size="icon-sm" variant="ghost" aria-label={`Đưa ${d.ten} xuống`} disabled={i === ds.length - 1 || dangGui} onClick={() => goi(() => doiThuTuDanhMucHanhDong(d.id, "xuong"))}>
                      <ArrowDownIcon />
                    </Button>
                  </div>
                </TableCell>
                <TableCell className="font-medium">{d.ten}</TableCell>
                <TableCell className="text-muted-foreground">{d.slug}</TableCell>
                <TableCell className="text-right tabular-nums">{d.soDacSan}</TableCell>
                <TableCell className="space-x-1 text-right">
                  <Button type="button" size="sm" variant="outline" onClick={() => moSua(d)}>
                    Sửa
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="destructive"
                    disabled={d.soDacSan > 0 || dangGui}
                    title={d.soDacSan > 0 ? "Còn Đặc sản (kể cả Ẩn): không xoá được" : undefined}
                    onClick={() => confirm(`Xoá Danh mục "${d.ten}"?`) && goi(() => xoaDanhMucHanhDong(d.id), "Đã xoá Danh mục.")}
                  >
                    Xoá
                  </Button>
                </TableCell>
              </TableRow>
            ),
          )}
        </TableBody>
      </Table>
      {ds.length === 0 && <p className="text-muted-foreground">Chưa có Danh mục.</p>}
      <p className="text-xs text-muted-foreground">Danh mục còn Đặc sản (kể cả Đặc sản đang Ẩn) thì không xoá được. Đổi slug thì slug cũ được lưu để chuyển hướng.</p>
    </div>
  );
}
