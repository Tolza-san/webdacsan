/** Đổi lỗi ràng buộc của SQLite (ghi đồng thời, dữ liệu vừa đổi) thành câu dễ hiểu; lỗi khác ném tiếp. */
export async function bocLoiGhi<T>(ghi: () => Promise<T>): Promise<T | { ok: false; loi: string }> {
  try {
    return await ghi();
  } catch (e) {
    const chu = String((e as { cause?: unknown })?.cause ?? e) + String(e);
    if (chu.includes("UNIQUE")) return { ok: false, loi: "Slug bị trùng. Tải lại trang rồi thử lại." };
    if (chu.includes("FOREIGN KEY")) return { ok: false, loi: "Dữ liệu liên quan vừa thay đổi. Tải lại trang rồi thử lại." };
    throw e;
  }
}
