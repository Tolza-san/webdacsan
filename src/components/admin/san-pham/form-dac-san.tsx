"use client";

import Link from "next/link";
import { ArrowDownIcon, ArrowUpIcon, PlusIcon, Trash2Icon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import { toast } from "sonner";
import { luuDacSanHanhDong, xoaDacSanHanhDong } from "@/app/admin/(co-quyen)/dac-san/hanh-dong";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import type { TrangThaiBan } from "@/db/schema";
import { TI_LE } from "@/lib/anh/khung-cat";
import type { DacSanDauVao } from "@/lib/quan-tri/dau-vao";
import { NHAN_BAT_BUOC, truongConThieu } from "@/lib/quan-tri/kiem-tra-dac-san";
import { taoSlug } from "@/lib/slug";
import { DanhSachAnh, doiCho, type AnhForm } from "./danh-sach-anh";
import { CongTacTrangThai } from "./cong-tac-trang-thai";
import { docSo, KhoiForm, LOP_SELECT, Truong } from "./truong";

type LuaChon = { id: number; ten: string };

type DongQc = {
  khoa: string;
  id?: number;
  ten: string;
  slug: string;
  slugTuDong: boolean;
  khoiLuongTinh: string;
  giaBan: string;
  giaGoc: string;
  canNangGram: string;
  tonKho: string;
  trangThai: TrangThaiBan;
};

const NHAN_TUY_CHON = [
  ["canhBao", "Cảnh báo"],
  ["thongTinDinhDuong", "Thông tin dinh dưỡng"],
  ["soTuCongBo", "Số tự công bố"],
] as const;
type KhoaNhan = (typeof NHAN_BAT_BUOC)[number][0] | (typeof NHAN_TUY_CHON)[number][0];
const NHAN_DAI: KhoaNhan[] = ["thanhPhan", "huongDanSuDung", "huongDanBaoQuan", "thongTinDinhDuong", "canhBao"];

const so = (n: number | null | undefined) => (n === null || n === undefined ? "" : String(n));

/**
 * Form Đặc sản một trang (mục 12): thông tin chung, nhãn (NĐ 37/2026), ảnh, bảng Quy cách sửa ngay
 * trong trang, SEO, công tắc Đang bán/Ẩn. Server kiểm tra lại mọi quy tắc; form chỉ phản chiếu.
 */
export function FormDacSan({
  id,
  giaTriDau,
  diaDanh,
  danhMuc,
  quyCachDaDung,
  coTheXoa,
}: {
  id: number | null;
  giaTriDau: DacSanDauVao;
  diaDanh: LuaChon[];
  danhMuc: LuaChon[];
  quyCachDaDung: number[];
  coTheXoa: boolean;
}) {
  const router = useRouter();
  const [dangLuu, batDauLuu] = useTransition();
  const [ten, setTen] = useState(giaTriDau.ten);
  const [slug, setSlug] = useState(giaTriDau.slug);
  const [slugTuDong, setSlugTuDong] = useState(id === null);
  const [diaDanhId, setDiaDanhId] = useState(so(giaTriDau.diaDanhId || null));
  const [danhMucId, setDanhMucId] = useState(so(giaTriDau.danhMucId || null));
  const [cauChuyen, setCauChuyen] = useState(giaTriDau.cauChuyen);
  const [trangThai, setTrangThai] = useState<TrangThaiBan>(giaTriDau.trangThai);
  const [thuTu, setThuTu] = useState(so(giaTriDau.thuTu));
  const [nhan, setNhan] = useState<Record<KhoaNhan, string>>(
    () => Object.fromEntries(Object.entries(giaTriDau.nhan).map(([k, v]) => [k, v ?? ""])) as Record<KhoaNhan, string>,
  );
  const [anh, setAnh] = useState<AnhForm[]>(giaTriDau.anh);
  const [qc, setQc] = useState<DongQc[]>(() =>
    giaTriDau.quyCach.map((q) => ({
      khoa: q.id ? `qc-${q.id}` : crypto.randomUUID(),
      id: q.id,
      ten: q.ten,
      slug: q.slug,
      slugTuDong: false,
      khoiLuongTinh: q.khoiLuongTinh,
      giaBan: so(q.giaBan),
      giaGoc: so(q.giaGoc),
      canNangGram: so(q.canNangGram),
      tonKho: so(q.tonKho),
      trangThai: q.trangThai,
    })),
  );
  const [seoTitle, setSeoTitle] = useState(giaTriDau.seoTitle ?? "");
  const [seoDesc, setSeoDesc] = useState(giaTriDau.seoDesc ?? "");
  const [loi, setLoi] = useState<{ loi: string; thieu?: string[] } | null>(null);
  const daDung = useMemo(() => new Set(quyCachDaDung), [quyCachDaDung]);

  const dauVao = (tt: TrangThaiBan = trangThai) => ({
    ten,
    slug,
    diaDanhId: Number(diaDanhId),
    danhMucId: Number(danhMucId),
    cauChuyen,
    trangThai: tt,
    thuTu: docSo(thuTu),
    nhan: {
      ...nhan,
      canhBao: nhan.canhBao || null,
      thongTinDinhDuong: nhan.thongTinDinhDuong || null,
      soTuCongBo: nhan.soTuCongBo || null,
    },
    anh,
    quyCach: qc.map((q) => ({
      ...(q.id ? { id: q.id } : {}),
      ten: q.ten,
      slug: q.slug,
      khoiLuongTinh: q.khoiLuongTinh,
      giaBan: docSo(q.giaBan),
      giaGoc: q.giaGoc.trim() === "" ? null : docSo(q.giaGoc),
      canNangGram: docSo(q.canNangGram),
      tonKho: docSo(q.tonKho),
      trangThai: q.trangThai,
    })),
    seoTitle: seoTitle || null,
    seoDesc: seoDesc || null,
  });
  const thieu = truongConThieu(dauVao());

  function suaQc(i: number, sua: Partial<DongQc>) {
    setQc((ds) =>
      ds.map((q, j) => {
        if (j !== i) return q;
        const moi = { ...q, ...sua };
        if (sua.ten !== undefined && moi.slugTuDong) moi.slug = taoSlug(sua.ten);
        return moi;
      }),
    );
  }

  function luu() {
    setLoi(null);
    batDauLuu(async () => {
      const kq = await luuDacSanHanhDong(id, dauVao());
      if (!kq.ok) {
        setLoi(kq);
        toast.error(kq.loi);
        return;
      }
      toast.success("Đã lưu Đặc sản.");
      if (id === null) router.push(`/admin/dac-san/${kq.id}`);
    });
  }

  function xoa() {
    if (id === null || !confirm(`Xoá hẳn Đặc sản "${ten}"? Không hoàn tác được.`)) return;
    batDauLuu(async () => {
      const kq = await xoaDacSanHanhDong(id);
      if (!kq.ok) {
        toast.error(kq.loi);
        return;
      }
      toast.success("Đã xoá Đặc sản.");
      router.push("/admin/dac-san");
    });
  }

  return (
    <form
      className="max-w-5xl space-y-6"
      onSubmit={(e) => {
        e.preventDefault();
        luu();
      }}
    >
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
          <Truong id="slug" nhan="Slug" batBuoc goiY={id !== null ? "Đổi slug thì slug cũ được lưu để chuyển hướng." : `/dac-san/${slug || "…"}`}>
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
          <Truong id="dia-danh" nhan="Địa danh" batBuoc>
            <select id="dia-danh" className={LOP_SELECT} value={diaDanhId} required onChange={(e) => setDiaDanhId(e.target.value)}>
              <option value="">Chọn Địa danh</option>
              {diaDanh.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.ten}
                </option>
              ))}
            </select>
          </Truong>
          <div className="grid grid-cols-[1fr_8rem] gap-4">
            <Truong id="danh-muc" nhan="Danh mục" batBuoc>
              <select id="danh-muc" className={LOP_SELECT} value={danhMucId} required onChange={(e) => setDanhMucId(e.target.value)}>
                <option value="">Chọn Danh mục</option>
                {danhMuc.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.ten}
                  </option>
                ))}
              </select>
            </Truong>
            <Truong id="thu-tu" nhan="Thứ tự" goiY="Nhỏ đứng trước">
              <Input id="thu-tu" inputMode="numeric" value={thuTu} onChange={(e) => setThuTu(e.target.value)} />
            </Truong>
          </div>
        </div>
        <Truong id="cau-chuyen" nhan="Câu chuyện" batBuoc goiY="Vài đoạn về nguồn gốc, cách làm. Dùng làm mô tả SEO nếu không nhập riêng.">
          <Textarea id="cau-chuyen" rows={6} value={cauChuyen} maxLength={10_000} onChange={(e) => setCauChuyen(e.target.value)} />
        </Truong>
      </KhoiForm>

      <KhoiForm tieuDe="Thông tin nhãn" moTa="Theo NĐ 37/2026, dùng chung cho mọi Quy cách và công khai trên trang Đặc sản.">
        <div className="grid gap-4 md:grid-cols-2">
          {[...NHAN_BAT_BUOC.map(([k, t]) => [k, t, true] as const), ...NHAN_TUY_CHON.map(([k, t]) => [k, t, false] as const)].map(
            ([khoa, tenTruong, batBuoc]) => {
              const nhanHienThi = tenTruong.charAt(0).toUpperCase() + tenTruong.slice(1);
              const idTruong = `nhan-${khoa}`;
              return (
                <Truong key={khoa} id={idTruong} nhan={nhanHienThi} batBuoc={batBuoc} goiY={khoa === "hanSuDung" ? "Dạng mô tả, ví dụ \"12 tháng kể từ ngày sản xuất\"" : undefined}>
                  {NHAN_DAI.includes(khoa) ? (
                    <Textarea id={idTruong} rows={3} value={nhan[khoa]} onChange={(e) => setNhan({ ...nhan, [khoa]: e.target.value })} />
                  ) : (
                    <Input id={idTruong} value={nhan[khoa]} onChange={(e) => setNhan({ ...nhan, [khoa]: e.target.value })} />
                  )}
                </Truong>
              );
            },
          )}
        </div>
      </KhoiForm>

      <KhoiForm tieuDe="Ảnh" moTa="Ảnh đầu tiên là ảnh đại diện. Cần ít nhất 1 ảnh để Đang bán.">
        <DanhSachAnh anh={anh} onChange={setAnh} ten={ten} tiLe={TI_LE.sanPham} />
      </KhoiForm>

      <KhoiForm tieuDe="Quy cách" moTa="Quy cách đã có trong đơn hoặc trong Hộp quà chỉ ẩn được, không xoá được.">
        <div className="overflow-x-auto">
          <Table className="min-w-[60rem]">
            <TableHeader>
              <TableRow>
                <TableHead className="w-40">Tên</TableHead>
                <TableHead className="w-32">Slug (?quy-cach=)</TableHead>
                <TableHead className="w-24">KL tịnh</TableHead>
                <TableHead className="w-28">Giá bán (đ)</TableHead>
                <TableHead className="w-28">Giá gốc (đ)</TableHead>
                <TableHead className="w-24">Cân nặng (g)</TableHead>
                <TableHead className="w-20">Tồn kho</TableHead>
                <TableHead className="w-24">Trạng thái</TableHead>
                <TableHead className="w-28" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {qc.map((q, i) => {
                const nhanDong = q.ten || `dòng ${i + 1}`;
                const khoaXoa = q.id !== undefined && daDung.has(q.id);
                return (
                  <TableRow key={q.khoa}>
                    <TableCell>
                      <Input aria-label={`Tên Quy cách ${i + 1}`} value={q.ten} placeholder="Hũ 500g" onChange={(e) => suaQc(i, { ten: e.target.value })} />
                    </TableCell>
                    <TableCell>
                      <Input aria-label={`Slug Quy cách ${nhanDong}`} value={q.slug} onChange={(e) => suaQc(i, { slug: e.target.value, slugTuDong: false })} />
                    </TableCell>
                    <TableCell>
                      <Input aria-label={`Khối lượng tịnh ${nhanDong}`} value={q.khoiLuongTinh} placeholder="500g" onChange={(e) => suaQc(i, { khoiLuongTinh: e.target.value })} />
                    </TableCell>
                    <TableCell>
                      <Input aria-label={`Giá bán ${nhanDong}`} inputMode="numeric" value={q.giaBan} onChange={(e) => suaQc(i, { giaBan: e.target.value })} />
                    </TableCell>
                    <TableCell>
                      <Input aria-label={`Giá gốc ${nhanDong}`} inputMode="numeric" value={q.giaGoc} placeholder="Không có" onChange={(e) => suaQc(i, { giaGoc: e.target.value })} />
                    </TableCell>
                    <TableCell>
                      <Input aria-label={`Cân nặng (gram, cả bao bì) ${nhanDong}`} inputMode="numeric" value={q.canNangGram} onChange={(e) => suaQc(i, { canNangGram: e.target.value })} />
                    </TableCell>
                    <TableCell>
                      {q.id === undefined ? (
                        <Input aria-label={`Tồn kho ban đầu ${nhanDong}`} inputMode="numeric" value={q.tonKho} onChange={(e) => suaQc(i, { tonKho: e.target.value })} />
                      ) : (
                        // Quy cách đã có: tồn kho đổi ở trang Tồn kho (có lý do, ghi nhật ký), không ghi đè từ form.
                        <Link href={`/admin/ton-kho?qc=${q.id}`} className="whitespace-nowrap underline-offset-4 hover:underline" title="Điều chỉnh ở trang Tồn kho">
                          {q.tonKho} · Điều chỉnh
                        </Link>
                      )}
                    </TableCell>
                    <TableCell>
                      <select
                        aria-label={`Trạng thái ${nhanDong}`}
                        className={LOP_SELECT}
                        value={q.trangThai}
                        onChange={(e) => suaQc(i, { trangThai: e.target.value as TrangThaiBan })}
                      >
                        <option value="dang_ban">Đang bán</option>
                        <option value="an">Ẩn</option>
                      </select>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-0.5">
                        <Button type="button" size="icon-sm" variant="ghost" aria-label={`Đưa ${nhanDong} lên`} disabled={i === 0} onClick={() => setQc(doiCho(qc, i, -1))}>
                          <ArrowUpIcon />
                        </Button>
                        <Button type="button" size="icon-sm" variant="ghost" aria-label={`Đưa ${nhanDong} xuống`} disabled={i === qc.length - 1} onClick={() => setQc(doiCho(qc, i, 1))}>
                          <ArrowDownIcon />
                        </Button>
                        {khoaXoa ? (
                          <Badge variant="outline" title="Đã có trong đơn hoặc Hộp quà: chỉ ẩn được">
                            Đã dùng
                          </Badge>
                        ) : (
                          <Button type="button" size="icon-sm" variant="ghost" aria-label={`Xoá ${nhanDong}`} onClick={() => setQc(qc.filter((_, j) => j !== i))}>
                            <Trash2Icon />
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
        <Button
          type="button"
          variant="outline"
          onClick={() =>
            setQc([
              ...qc,
              { khoa: crypto.randomUUID(), ten: "", slug: "", slugTuDong: true, khoiLuongTinh: "", giaBan: "", giaGoc: "", canNangGram: "", tonKho: "0", trangThai: "dang_ban" },
            ])
          }
        >
          <PlusIcon />
          Thêm Quy cách
        </Button>
        <p className="text-xs text-muted-foreground">Tiền là số nguyên VND; cân nặng tính cả bao bì, bằng gram. Lưu cả form để ghi bảng Quy cách.</p>
      </KhoiForm>

      <KhoiForm tieuDe="SEO" moTa="Để trống thì dùng tên và câu chuyện.">
        <div className="grid gap-4">
          <Truong id="seo-title" nhan="Tiêu đề SEO">
            <Input id="seo-title" value={seoTitle} maxLength={120} onChange={(e) => setSeoTitle(e.target.value)} />
          </Truong>
          <Truong id="seo-desc" nhan="Mô tả SEO" goiY={`${seoDesc.length}/160 ký tự nên dùng`}>
            <Textarea id="seo-desc" rows={2} value={seoDesc} maxLength={300} onChange={(e) => setSeoDesc(e.target.value)} />
          </Truong>
        </div>
      </KhoiForm>

      <KhoiForm tieuDe="Trạng thái">
        <CongTacTrangThai giaTri={trangThai} onChange={setTrangThai} khoaDangBan={thieu.length > 0 && trangThai !== "dang_ban"} />
        {thieu.length > 0 && (
          <Alert variant={trangThai === "dang_ban" ? "destructive" : "default"}>
            <AlertTitle>Còn thiếu để Đang bán</AlertTitle>
            <AlertDescription>
              <ul className="list-disc pl-4">
                {thieu.map((t) => (
                  <li key={t}>{t}</li>
                ))}
              </ul>
            </AlertDescription>
          </Alert>
        )}
      </KhoiForm>

      {loi && (
        <Alert variant="destructive" aria-live="polite">
          <AlertTitle>{loi.loi}</AlertTitle>
          {loi.thieu && (
            <AlertDescription>
              <ul className="list-disc pl-4">
                {loi.thieu.map((t) => (
                  <li key={t}>{t}</li>
                ))}
              </ul>
            </AlertDescription>
          )}
        </Alert>
      )}

      <div className="sticky bottom-0 flex items-center gap-2 border-t bg-background py-3">
        <Button type="submit" disabled={dangLuu}>
          {dangLuu ? "Đang lưu…" : id === null ? "Tạo Đặc sản" : "Lưu"}
        </Button>
        {id !== null &&
          (coTheXoa ? (
            <Button type="button" variant="destructive" disabled={dangLuu} onClick={xoa}>
              Xoá
            </Button>
          ) : (
            <span className="text-xs text-muted-foreground">Đã có trong đơn hoặc Hộp quà: chỉ ẩn được, không xoá được.</span>
          ))}
      </div>
    </form>
  );
}
