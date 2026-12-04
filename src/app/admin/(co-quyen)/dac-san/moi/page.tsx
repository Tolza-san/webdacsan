import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { FormDacSan } from "@/components/admin/san-pham/form-dac-san";
import { getDb } from "@/db";
import { taiDanhMucHang } from "@/lib/danh-muc-hang/tai";
import type { DacSanDauVao } from "@/lib/quan-tri/dau-vao";
import { yeuCauAdmin } from "@/lib/quyen";

export const metadata: Metadata = { title: "Thêm Đặc sản" };

const TRONG: DacSanDauVao = {
  ten: "",
  slug: "",
  diaDanhId: 0,
  danhMucId: 0,
  cauChuyen: "",
  trangThai: "an",
  thuTu: 0,
  nhan: {
    tenHangHoa: "",
    thanhPhan: "",
    xuatXu: "Việt Nam",
    donViChiuTrachNhiem: "",
    diaChiDonVi: "",
    hanSuDung: "",
    huongDanSuDung: "",
    huongDanBaoQuan: "",
    canhBao: null,
    thongTinDinhDuong: null,
    soTuCongBo: null,
  },
  anh: [],
  quyCach: [],
  seoTitle: null,
  seoDesc: null,
};

export default function TrangThemDacSan() {
  return (
    <>
      <p className="text-sm">
        <Link href="/admin/dac-san" className="text-muted-foreground hover:underline">
          ← Đặc sản
        </Link>
      </p>
      <h1 className="mb-6 text-2xl font-semibold">Thêm Đặc sản</h1>
      <Suspense fallback={<p className="text-muted-foreground">Đang tải…</p>}>
        <NoiDung />
      </Suspense>
    </>
  );
}

async function NoiDung() {
  await yeuCauAdmin();
  const dm = await taiDanhMucHang(getDb());
  if (dm.diaDanh.length === 0 || dm.danhMuc.length === 0) {
    return (
      <p className="text-muted-foreground">
        Cần có ít nhất một <Link href="/admin/dia-danh/moi" className="underline">Địa danh</Link> và một{" "}
        <Link href="/admin/danh-muc" className="underline">Danh mục</Link> trước.
      </p>
    );
  }
  return (
    <FormDacSan
      id={null}
      giaTriDau={TRONG}
      diaDanh={dm.diaDanh.map(({ id, ten }) => ({ id, ten }))}
      danhMuc={dm.danhMuc.map(({ id, ten }) => ({ id, ten }))}
      quyCachDaDung={[]}
      coTheXoa={false}
    />
  );
}
