/**
 * Đổi ảnh giữ chỗ (.svg) sang ảnh thật (.webp) trong một DB ĐÃ CÓ dữ liệu mẫu (dev, preview, production).
 * DB mới (`pnpm db:reset`) không cần: dữ liệu mẫu đã trỏ sẵn tới .webp.
 *
 * Chỉ đổi đúng các URL ảnh mẫu cũ (`/anh-mau/<loai>/<slug>.svg`) của những món có ảnh thật trong
 * `src/db/seed/anh-that.json`; không đụng ảnh admin đã tải lên hay ảnh đã sửa tay. Chạy lại không đổi gì thêm.
 *
 * Chạy thử (không ghi): `pnpm data:doi-anh-that --thu`. Ghi thật: `pnpm data:doi-anh-that`.
 * Biến môi trường DB nạp như các lệnh db:* (chốt chặn DB đích vẫn áp dụng). Sau khi ghi production,
 * deploy lại để trang (cache "use cache") đọc dữ liệu mới; ảnh .svg cũ giữ trong repo tới khi mọi DB đã đổi.
 */
import { eq } from "drizzle-orm";
import { anhDacSan, anhHopQua, diaDanh } from "@/db/schema";
import { DU_LIEU_MAU } from "@/db/seed/du-lieu-mau";
import { prepareDb, run } from "./lib";

const thu = process.argv.includes("--thu");

void run(async () => {
  const { db } = prepareDb();
  const doi: { bang: "anh_dac_san" | "anh_hop_qua" | "dia_danh"; cu: string; moi: string }[] = [];
  for (const s of DU_LIEU_MAU.dacSan) {
    const moi = s.anh[0]?.url;
    if (moi?.endsWith(".webp")) doi.push({ bang: "anh_dac_san", cu: moi.replace(/\.webp$/, ".svg"), moi });
  }
  for (const h of DU_LIEU_MAU.hopQua) {
    const moi = h.anh[0]?.url;
    if (moi?.endsWith(".webp")) doi.push({ bang: "anh_hop_qua", cu: moi.replace(/\.webp$/, ".svg"), moi });
  }
  for (const d of DU_LIEU_MAU.diaDanh) {
    if (d.anhBia.endsWith(".webp")) doi.push({ bang: "dia_danh", cu: d.anhBia.replace(/\.webp$/, ".svg"), moi: d.anhBia });
  }

  let tong = 0;
  await db.transaction(async (tx) => {
    for (const d of doi) {
      const ketQua =
        d.bang === "anh_dac_san"
          ? await tx.select({ id: anhDacSan.id }).from(anhDacSan).where(eq(anhDacSan.url, d.cu))
          : d.bang === "anh_hop_qua"
            ? await tx.select({ id: anhHopQua.id }).from(anhHopQua).where(eq(anhHopQua.url, d.cu))
            : await tx.select({ id: diaDanh.id }).from(diaDanh).where(eq(diaDanh.anhBia, d.cu));
      if (ketQua.length === 0) continue;
      tong += ketQua.length;
      console.log(`${thu ? "[thử] " : ""}${d.bang}: ${d.cu} → ${d.moi} (${ketQua.length} dòng)`);
      if (thu) continue;
      if (d.bang === "anh_dac_san") await tx.update(anhDacSan).set({ url: d.moi }).where(eq(anhDacSan.url, d.cu));
      else if (d.bang === "anh_hop_qua") await tx.update(anhHopQua).set({ url: d.moi }).where(eq(anhHopQua.url, d.cu));
      else await tx.update(diaDanh).set({ anhBia: d.moi }).where(eq(diaDanh.anhBia, d.cu));
    }
  });
  console.log(`✓ ${thu ? "Sẽ đổi" : "Đã đổi"} ${tong} dòng.`);
});
