import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Anh } from "@/components/cua-hang/anh";
import { GiaHopQua } from "@/components/cua-hang/gia-hop-qua";
import { DongBoTuKhoa } from "@/components/cua-hang/dong-bo-tu-khoa";
import { OTimKiem } from "@/components/cua-hang/o-tim-kiem";
import { LuoiDacSan } from "@/components/cua-hang/the-dac-san";
import { timKiem } from "@/lib/danh-muc-hang/xem";
import { layDanhMucHang } from "@/lib/doc-du-lieu";

// Trang kết quả đổi theo từ khoá: không cho Google lập chỉ mục, nhưng vẫn đi theo link sang sản phẩm.
export const metadata: Metadata = {
  title: "Tìm kiếm",
  robots: { index: false, follow: true },
};

const ID_O = "o-tim-kiem-trang";
const ID_THONG_BAO = "thong-bao-ket-qua";

export default function TrangTimKiem({ searchParams }: PageProps<"/tim-kiem">) {
  return (
    <div className="mx-auto khung-cua-hang px-4 pt-5 pb-12 md:py-12">
      <h1 className="font-heading text-3xl md:text-4xl">Tìm kiếm</h1>
      {/* Ô nhập nằm ngoài Suspense: chỉ có một ô từ lúc trang hiện, chữ gõ sớm không mất khi phần kết quả tới. */}
      {/* Tên landmark khác ô trên header ("Tìm sản phẩm") để trình đọc màn hình phân biệt được hai ô. */}
      <OTimKiem id={ID_O} nen="sang" nhan="Tìm kiếm trên trang này" className="mt-4 max-w-xl" />
      {/* Vùng báo số kết quả nằm ngoài Suspense: có sẵn từ đầu nên mỗi lần tìm đều được đọc lên (DongBoTuKhoa ghi vào). */}
      <p id={ID_THONG_BAO} role="status" aria-atomic="true" className="sr-only" />
      <Suspense>
        <KetQua searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function KetQua({ searchParams }: Pick<PageProps<"/tim-kiem">, "searchParams">) {
  const q = (await searchParams).q;
  const tuKhoa = (Array.isArray(q) ? q[0] : q)?.trim() ?? "";
  const kq = timKiem(await layDanhMucHang(), tuKhoa);
  const soKq = kq ? kq.dacSan.length + kq.hopQua.length : 0;
  const cauKq = soKq === 0 ? `Không tìm thấy sản phẩm nào cho “${tuKhoa}”.` : `${soKq} kết quả cho “${tuKhoa}”`;

  return (
    <>
      <DongBoTuKhoa idO={ID_O} tuKhoa={tuKhoa} idThongBao={ID_THONG_BAO} thongBao={kq ? cauKq : ""} />

      {!kq && <p className="mt-6 text-stone-600">Gõ tên đặc sản, hộp quà, quy cách hoặc vùng miền, ví dụ “bánh pía”, “Huế”.</p>}

      {kq && (
        <>
          {/* Bản hiện ra mắt; trình đọc màn hình nghe câu này qua vùng thông báo ngoài Suspense. */}
          <p className="mt-6 text-stone-600">{cauKq}</p>

          {soKq === 0 && (
            <p className="mt-2 text-sm text-stone-600">
              Thử từ khác, hoặc xem{" "}
              <Link href="/hop-qua" className="underline">
                mọi hộp quà
              </Link>{" "}
              và{" "}
              <Link href="/dia-danh" className="underline">
                đặc sản theo địa danh
              </Link>
              .
            </p>
          )}

          {kq.hopQua.length > 0 && (
            <section aria-labelledby="kq-hop-qua" className="mt-8">
              <h2 id="kq-hop-qua" className="font-heading text-2xl">
                Hộp quà <span className="text-base text-stone-500">({kq.hopQua.length})</span>
              </h2>
              <div className="mt-3 grid gap-4 md:grid-cols-2">
                {kq.hopQua.map((h) => (
                  <Link key={h.slug} href={`/hop-qua/${h.slug}`} className="flex gap-3 bg-cream-deep hover:bg-cream-deep/70">
                    <Anh src={h.anh.url} alt="" co="nho" className="h-28 w-24 shrink-0" />
                    <div className="py-3 pr-3">
                      <p className="font-heading text-lg leading-snug">{h.ten}</p>
                      <p className="mt-1 text-xs text-stone-600">{h.thanhPhan.length} món</p>
                      <div className="mt-2">
                        <GiaHopQua hop={h} />
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          )}

          {kq.dacSan.length > 0 && (
            <section aria-labelledby="kq-dac-san" className="mt-10">
              <h2 id="kq-dac-san" className="mb-4 font-heading text-2xl">
                Đặc sản <span className="text-base text-stone-500">({kq.dacSan.length})</span>
              </h2>
              <LuoiDacSan dacSan={kq.dacSan} />
            </section>
          )}
        </>
      )}
    </>
  );
}
