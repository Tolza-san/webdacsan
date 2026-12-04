"use client";

import { PlusIcon, Trash2Icon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { luuHopQuaHanhDong, xoaHopQuaHanhDong } from "@/app/admin/(co-quyen)/hop-qua/hanh-dong";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import type { TrangThaiBan } from "@/db/schema";
import { TI_LE } from "@/lib/anh/khung-cat";
import { dinhDangCanNang, dinhDangTien } from "@/lib/dinh-dang";
import type { HopQuaDauVao } from "@/lib/quan-tri/dau-vao";
import { boDau, taoSlug } from "@/lib/slug";
import { canNangHop, giaHop, giaMuaLe, soHopConBan, type ThanhPhanHopQua } from "@/lib/tien/hop-qua";
import { CongTacTrangThai } from "./cong-tac-trang-thai";
import { DanhSachAnh, type AnhForm } from "./danh-sach-anh";
import { docSo, KhoiForm, Truong } from "./truong";

/** Một Quy cách chọn được làm thành phần (kèm tên Đặc sản, giá, tồn kho hiện tại). */
export type LuaChonQuyCach = {
  id: number;
  dacSanTen: string;
  quyCachTen: string;
  giaBan: number;
  tonKho: number;
  canNangGram: number;
  /** Quy cách và Đặc sản của nó đều Đang bán. */
  dangBan: boolean;
};

type DongTp = { quyCachId: number; soLuong: string };

const SO_KET_QUA = 8;

/**
 * Form Hộp quà (mục 12): chọn thành phần bằng ô tìm Quy cách, xem trực tiếp giá hộp, giá mua lẻ,
 * số hộp còn bán được (hàm thuần của mục 4.1), ô "Nổi bật trên trang chủ".
 */
export function FormHopQua({
  id,
  giaTriDau,
  luaChon,
  hopNoiBatKhac,
  coTheXoa,
}: {
  id: number | null;
  giaTriDau: HopQuaDauVao;
  luaChon: LuaChonQuyCach[];
  /** Tên hộp đang Nổi bật (khác hộp này), để báo sẽ bị bỏ. */
  hopNoiBatKhac: string | null;
  coTheXoa: boolean;
}) {
  const router = useRouter();
  const [dangLuu, batDauLuu] = useTransition();
  const [ten, setTen] = useState(giaTriDau.ten);
  const [slug, setSlug] = useState(giaTriDau.slug);
  const [slugTuDong, setSlugTuDong] = useState(id === null);
  const [moTa, setMoTa] = useState(giaTriDau.moTa);
  const [phanTramGiam, setPhanTramGiam] = useState(String(giaTriDau.phanTramGiam));
  const [canNangVo, setCanNangVo] = useState(String(giaTriDau.canNangVoGram));
  const [trangThai, setTrangThai] = useState<TrangThaiBan>(giaTriDau.trangThai);
  const [noiBat, setNoiBat] = useState(giaTriDau.noiBat);
  const [anh, setAnh] = useState<AnhForm[]>(giaTriDau.anh);
  const [tp, setTp] = useState<DongTp[]>(giaTriDau.thanhPhan.map((t) => ({ quyCachId: t.quyCachId, soLuong: String(t.soLuong) })));
  const [seoTitle, setSeoTitle] = useState(giaTriDau.seoTitle ?? "");
  const [seoDesc, setSeoDesc] = useState(giaTriDau.seoDesc ?? "");
  const [tim, setTim] = useState("");
  const [loi, setLoi] = useState<string | null>(null);

  const theoId = new Map(luaChon.map((q) => [q.id, q]));
  const daChon = new Set(tp.map((t) => t.quyCachId));
  const tuKhoa = boDau(tim.trim());
  const ketQua = tuKhoa
    ? luaChon.filter((q) => !daChon.has(q.id) && boDau(`${q.dacSanTen} ${q.quyCachTen}`).includes(tuKhoa)).slice(0, SO_KET_QUA)
    : [];

  // Xem trực tiếp: chỉ tính khi mọi số hợp lệ.
  const giam = docSo(phanTramGiam);
  const vo = docSo(canNangVo);
  const tinhTien: ThanhPhanHopQua[] | null = tp.every((t) => Number.isInteger(docSo(t.soLuong)) && docSo(t.soLuong) >= 1)
    ? tp.flatMap((t) => {
        const q = theoId.get(t.quyCachId);
        return q ? [{ giaBan: q.giaBan, soLuong: docSo(t.soLuong), tonKho: q.tonKho, canNangGram: q.canNangGram, dangBan: q.dangBan }] : [];
      })
    : null;
  const giamHopLe = Number.isInteger(giam) && giam >= 0 && giam <= 100;
  const voHopLe = Number.isInteger(vo) && vo >= 0;

  function luu() {
    setLoi(null);
    batDauLuu(async () => {
      const kq = await luuHopQuaHanhDong(id, {
        ten,
        slug,
        moTa,
        phanTramGiam: giam,
        canNangVoGram: vo,
        trangThai,
        noiBat,
        anh,
        thanhPhan: tp.map((t) => ({ quyCachId: t.quyCachId, soLuong: docSo(t.soLuong) })),
        seoTitle: seoTitle || null,
        seoDesc: seoDesc || null,
      });
      if (!kq.ok) {
        setLoi(kq.thieu ? `${kq.loi} Thiếu: ${kq.thieu.join(", ")}` : kq.loi);
        toast.error(kq.loi);
        return;
      }
      toast.success("Đã lưu Hộp quà.");
      if (id === null) router.push(`/admin/hop-qua/${kq.id}`);
    });
  }

  function xoa() {
    if (id === null || !confirm(`Xoá hẳn Hộp quà "${ten}"? Không hoàn tác được.`)) return;
    batDauLuu(async () => {
      const kq = await xoaHopQuaHanhDong(id);
      if (!kq.ok) {
        toast.error(kq.loi);
        return;
      }
      toast.success("Đã xoá Hộp quà.");
      router.push("/admin/hop-qua");
    });
  }

  return (
    <form
      className="grid max-w-6xl gap-6 lg:grid-cols-[1fr_18rem]"
      onSubmit={(e) => {
        e.preventDefault();
        luu();
      }}
    >
      <div className="min-w-0 space-y-6">
        <KhoiForm tieuDe="Thông tin chung">
          <div className="grid gap-4 md:grid-cols-2">
            <Truong id="ten" nhan="Tên" batBuoc>
              <Input
                id="ten"
                value={ten}
                required
                maxLength={120}
                onChange={(e) => {
                  setTen(e.target.value);
                  if (slugTuDong) setSlug(taoSlug(e.target.value));
                }}
              />
            </Truong>
            <Truong id="slug" nhan="Slug" batBuoc goiY={id !== null ? "Đổi slug thì slug cũ được lưu để chuyển hướng." : `/hop-qua/${slug || "…"}`}>
              <Input
                id="slug"
                value={slug}
                required
                maxLength={80}
                onChange={(e) => {
                  setSlug(e.target.value);
                  setSlugTuDong(false);
                }}
              />
            </Truong>
            <Truong id="phan-tram-giam" nhan="Giảm so với mua lẻ (%)" batBuoc>
              <Input id="phan-tram-giam" inputMode="numeric" value={phanTramGiam} onChange={(e) => setPhanTramGiam(e.target.value)} />
            </Truong>
            <Truong id="can-nang-vo" nhan="Cân nặng vỏ hộp (g)" batBuoc>
              <Input id="can-nang-vo" inputMode="numeric" value={canNangVo} onChange={(e) => setCanNangVo(e.target.value)} />
            </Truong>
          </div>
          <Truong id="mo-ta" nhan="Mô tả">
            <Textarea id="mo-ta" rows={4} value={moTa} maxLength={5000} onChange={(e) => setMoTa(e.target.value)} />
          </Truong>
        </KhoiForm>

        <KhoiForm tieuDe="Thành phần" moTa="Tìm Quy cách theo tên Đặc sản hoặc tên Quy cách, rồi đặt số lượng.">
          <div className="space-y-2">
            <Label htmlFor="tim-quy-cach">Tìm Quy cách</Label>
            <Input id="tim-quy-cach" type="search" value={tim} placeholder="Ví dụ: pía, trà 200g" onChange={(e) => setTim(e.target.value)} />
            {tuKhoa && (
              <ul aria-label="Kết quả tìm" className="divide-y rounded-lg border">
                {ketQua.length === 0 && <li className="p-2 text-sm text-muted-foreground">Không thấy Quy cách phù hợp.</li>}
                {ketQua.map((q) => (
                  <li key={q.id} className="flex items-center gap-3 p-2 text-sm">
                    <span className="min-w-0 flex-1">
                      <span className="font-medium">{q.dacSanTen}</span> – {q.quyCachTen}
                      {!q.dangBan && (
                        <Badge variant="secondary" className="ml-2">
                          Ẩn
                        </Badge>
                      )}
                    </span>
                    <span className="tabular-nums">{dinhDangTien(q.giaBan)}</span>
                    <span className="w-20 text-right text-muted-foreground tabular-nums">Kho {q.tonKho}</span>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      aria-label={`Thêm ${q.dacSanTen} – ${q.quyCachTen}`}
                      onClick={() => {
                        setTp([...tp, { quyCachId: q.id, soLuong: "1" }]);
                        setTim("");
                      }}
                    >
                      <PlusIcon />
                      Thêm
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </div>
          {tp.length === 0 ? (
            <p className="text-sm text-muted-foreground">Chưa có thành phần.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Đặc sản – Quy cách</TableHead>
                  <TableHead className="text-right">Giá bán</TableHead>
                  <TableHead className="text-right">Tồn kho</TableHead>
                  <TableHead className="w-24">Số lượng</TableHead>
                  <TableHead className="w-10" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {tp.map((t, i) => {
                  const q = theoId.get(t.quyCachId);
                  const tenTp = q ? `${q.dacSanTen} – ${q.quyCachTen}` : `Quy cách #${t.quyCachId}`;
                  return (
                    <TableRow key={t.quyCachId}>
                      <TableCell>
                        {tenTp}
                        {q && !q.dangBan && (
                          <Badge variant="secondary" className="ml-2" title="Thành phần Ẩn tính là tồn kho 0">
                            Ẩn
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-right tabular-nums">{q ? dinhDangTien(q.giaBan) : "–"}</TableCell>
                      <TableCell className="text-right tabular-nums">{q?.tonKho ?? "–"}</TableCell>
                      <TableCell>
                        <Input
                          aria-label={`Số lượng ${tenTp}`}
                          inputMode="numeric"
                          value={t.soLuong}
                          onChange={(e) => setTp(tp.map((x, j) => (j === i ? { ...x, soLuong: e.target.value } : x)))}
                        />
                      </TableCell>
                      <TableCell>
                        <Button type="button" size="icon-sm" variant="ghost" aria-label={`Bỏ ${tenTp}`} onClick={() => setTp(tp.filter((_, j) => j !== i))}>
                          <Trash2Icon />
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </KhoiForm>

        <KhoiForm tieuDe="Ảnh" moTa="Ảnh đầu tiên là ảnh đại diện. Cần ít nhất 1 ảnh để Đang bán.">
          <DanhSachAnh anh={anh} onChange={setAnh} ten={ten} tiLe={TI_LE.sanPham} />
        </KhoiForm>

        <KhoiForm tieuDe="SEO" moTa="Để trống thì dùng tên và mô tả.">
          <Truong id="seo-title" nhan="Tiêu đề SEO">
            <Input id="seo-title" value={seoTitle} maxLength={120} onChange={(e) => setSeoTitle(e.target.value)} />
          </Truong>
          <Truong id="seo-desc" nhan="Mô tả SEO" goiY={`${seoDesc.length}/160 ký tự nên dùng`}>
            <Textarea id="seo-desc" rows={2} value={seoDesc} maxLength={300} onChange={(e) => setSeoDesc(e.target.value)} />
          </Truong>
        </KhoiForm>
      </div>

      <aside className="space-y-4 lg:sticky lg:top-4 lg:self-start">
        <KhoiForm tieuDe="Giá tính được">
          <dl aria-live="polite" className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-2 text-sm">
            <dt className="text-muted-foreground">Giá mua lẻ</dt>
            <dd className="text-right tabular-nums line-through">{tinhTien ? dinhDangTien(giaMuaLe(tinhTien)) : "–"}</dd>
            <dt className="font-medium">Giá hộp</dt>
            <dd className="text-right text-base font-semibold tabular-nums">{tinhTien && giamHopLe ? dinhDangTien(giaHop(tinhTien, giam)) : "–"}</dd>
            <dt className="text-muted-foreground">Số hộp còn bán</dt>
            <dd className="text-right tabular-nums">{tinhTien ? soHopConBan(tinhTien) : "–"}</dd>
            <dt className="text-muted-foreground">Cân nặng</dt>
            <dd className="text-right tabular-nums">{tinhTien && voHopLe ? dinhDangCanNang(canNangHop(tinhTien, vo)) : "–"}</dd>
          </dl>
          <p className="text-xs text-muted-foreground">Theo giá bán và tồn kho hiện tại của từng Quy cách; giá hộp làm tròn xuống nghìn đồng.</p>
        </KhoiForm>
        <KhoiForm tieuDe="Hiển thị">
          <CongTacTrangThai giaTri={trangThai} onChange={setTrangThai} />
          <Label className="font-normal">
            <Checkbox checked={noiBat} onCheckedChange={(v) => setNoiBat(v === true)} />
            Nổi bật trên trang chủ
          </Label>
          {noiBat && hopNoiBatKhac && <p className="text-xs text-muted-foreground">Hộp &quot;{hopNoiBatKhac}&quot; sẽ thôi Nổi bật.</p>}
        </KhoiForm>
        {loi && (
          <Alert variant="destructive" aria-live="polite">
            <AlertTitle>Chưa lưu được</AlertTitle>
            <AlertDescription>{loi}</AlertDescription>
          </Alert>
        )}
        <div className="flex flex-wrap items-center gap-2">
          <Button type="submit" disabled={dangLuu}>
            {dangLuu ? "Đang lưu…" : id === null ? "Tạo Hộp quà" : "Lưu"}
          </Button>
          {id !== null &&
            (coTheXoa ? (
              <Button type="button" variant="destructive" disabled={dangLuu} onClick={xoa}>
                Xoá
              </Button>
            ) : (
              <span className="text-xs text-muted-foreground">Đã có trong đơn: chỉ ẩn được.</span>
            ))}
        </div>
      </aside>
    </form>
  );
}
