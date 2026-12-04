import { Button } from "@/components/ui/button";

// Trang tạm của bước 1: kiểm tra font, design token và shadcn/ui.
// Bước 3 thay bằng trang chủ thật (mục 11 của đặc tả).
export default function Home() {
  return (
    <main className="flex flex-1 flex-col bg-cream text-navy">
      <header className="bg-navy text-cream-deep">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-center px-4">
          <span className="font-heading text-xl tracking-wide">Đặc Sản Quê Nhà</span>
        </div>
      </header>

      <section className="mx-auto flex max-w-3xl flex-1 flex-col items-center justify-center gap-6 px-4 py-20 text-center">
        <p className="text-xs uppercase tracking-[0.3em] text-bronze">Đang dựng khung</p>
        <h1 className="font-heading text-4xl leading-tight md:text-5xl">
          Quà quê ba miền, gói trọn trong từng hộp quà
        </h1>
        <div className="h-px w-24 bg-gold" />
        <p className="max-w-xl text-stone-600">
          Bánh pía Sóc Trăng, mè xửng Huế, trà Thái Nguyên, nước mắm Phú Quốc: cửa hàng đang được
          xây dựng.
        </p>
        <div className="flex gap-3">
          <Button>Nút shadcn</Button>
          <Button variant="outline">Nút viền</Button>
        </div>
        <div className="mt-6 grid grid-cols-5 gap-2 text-[10px]">
          {[
            ["bg-navy text-cream", "navy"],
            ["bg-gold", "gold"],
            ["bg-bronze text-cream", "bronze"],
            ["bg-cream border", "cream"],
            ["bg-cream-deep", "cream-deep"],
          ].map(([className, name]) => (
            <div key={name} className={`flex h-14 w-20 items-end p-1 ${className}`}>
              {name}
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
