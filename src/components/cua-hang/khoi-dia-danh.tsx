import Link from "next/link";
import { Anh } from "./anh";
import { DaiTruot } from "./dai-truot";
import { NhanNho } from "./nhan-nho";
import { MIEN, type Mien } from "@/lib/dia-gioi";
import { TEN_MIEN, type tongHopDiaDanh } from "@/lib/danh-muc-hang/xem";

type TheoMien = ReturnType<typeof tongHopDiaDanh>;

/**
 * Trang chủ: "Đặc sản theo Địa danh" (mục 11.2). Mỗi miền một thẻ: ảnh bìa Địa danh đầu của miền,
 * rồi link tới từng Địa danh có món đang bán (kèm số món). Máy tính 3 cột; điện thoại dải vuốt ngang.
 */
export function KhoiDiaDanh({ theoMien, kieu }: { theoMien: TheoMien; kieu: "may-tinh" | "dien-thoai" }) {
  const mien = MIEN.filter((m) => theoMien[m].some((d) => d.mon.length > 0));
  if (mien.length === 0) return null;

  const the = (m: Mien, cls: string) => {
    const ds = theoMien[m].filter((d) => d.mon.length > 0);
    return (
      <div key={m} className={`flex flex-col bg-cream-deep ${cls}`}>
        <Anh src={ds[0].diaDanh.anhBia} alt="" co="lon" className="aspect-video" />
        <div className="p-5">
          <NhanNho>{TEN_MIEN[m]}</NhanNho>
          <ul className="mt-2 space-y-1">
            {ds.map(({ diaDanh, mon }) => (
              <li key={diaDanh.slug}>
                <Link href={`/dia-danh/${diaDanh.slug}`} className="inline-flex min-h-11 items-baseline gap-2 py-1 hover:underline md:min-h-0">
                  <span className="font-heading text-xl">{diaDanh.ten}</span>
                  <span className="text-sm text-stone-600">{mon.length} món</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
    );
  };

  return (
    <section aria-labelledby={`tieu-de-dia-danh-${kieu}`}>
      <div className="mx-4 flex items-baseline justify-between border-b border-stone-300 pb-2">
        <h2 id={`tieu-de-dia-danh-${kieu}`} className="font-heading text-2xl md:text-3xl">
          Đặc sản theo Địa danh
        </h2>
        <Link href="/dia-danh" className="text-sm underline">
          Mọi địa danh
        </Link>
      </div>
      {kieu === "may-tinh" ? (
        <div className="mt-6 grid grid-cols-3 gap-6 px-4">{mien.map((m) => the(m, ""))}</div>
      ) : (
        <DaiTruot ten="Địa danh" className="mt-4 gap-3 px-4" doCaoNut="top-[calc(0.5rem+24vw)]">
          {mien.map((m) => the(m, "w-[85%] shrink-0 snap-center"))}
        </DaiTruot>
      )}
    </section>
  );
}
