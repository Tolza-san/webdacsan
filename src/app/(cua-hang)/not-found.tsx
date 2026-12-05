import Link from "next/link";

export default function KhongTimThay() {
  return (
    <div className="mx-auto max-w-xl px-4 py-24 text-center">
      <p className="text-xs uppercase tracking-[0.3em] text-bronze-dam">404</p>
      <h1 className="mt-2 font-heading text-4xl">Không tìm thấy trang</h1>
      <p className="mt-4 text-stone-600">Trang bạn tìm không có hoặc đã được chuyển đi.</p>
      <Link href="/" className="mt-8 inline-block bg-son-mai px-7 py-3 text-[#f1e3c6]">
        Về trang chủ
      </Link>
    </div>
  );
}
