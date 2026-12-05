import { CANH_DAI_TOI_DA, tinhKhungCat } from "./khung-cat";

/**
 * Chạy ở trình duyệt: cắt giữa theo tỉ lệ, thu nhỏ cạnh dài ≤ 2.000px, nén WebP (hoặc JPEG nếu
 * trình duyệt không mã hoá được WebP) chất lượng 0,85, rồi tải lên `/api/admin/anh`.
 * Khung cắt chỉnh tay là [P2]: hiện luôn cắt giữa.
 */

const CHAT_LUONG = 0.85;

function canvasThanhBlob(canvas: HTMLCanvasElement, loai: string): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, loai, CHAT_LUONG));
}

export async function xuLyAnh(tep: File, tiLe: number): Promise<Blob> {
  const anh = await createImageBitmap(tep, { imageOrientation: "from-image" });
  try {
    const k = tinhKhungCat(anh.width, anh.height, tiLe, CANH_DAI_TOI_DA);
    const canvas = document.createElement("canvas");
    canvas.width = k.dw;
    canvas.height = k.dh;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Trình duyệt không hỗ trợ xử lý ảnh.");
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(anh, k.sx, k.sy, k.sw, k.sh, 0, 0, k.dw, k.dh);
    const webp = await canvasThanhBlob(canvas, "image/webp");
    if (webp?.type === "image/webp") return webp;
    const jpeg = await canvasThanhBlob(canvas, "image/jpeg");
    if (!jpeg) throw new Error("Không nén được ảnh.");
    return jpeg;
  } finally {
    anh.close();
  }
}

/** Xử lý rồi tải lên; trả về URL ảnh. Ném Error với thông báo tiếng Việt khi lỗi. */
export async function xuLyVaTaiAnh(tep: File, tiLe: number): Promise<string> {
  if (!["image/jpeg", "image/png", "image/webp"].includes(tep.type)) {
    throw new Error("Chỉ nhận ảnh JPEG, PNG hoặc WebP.");
  }
  const blob = await xuLyAnh(tep, tiLe);
  const fd = new FormData();
  fd.append("tep", blob, blob.type === "image/webp" ? "anh.webp" : "anh.jpg");
  const res = await fetch("/api/admin/anh", { method: "POST", body: fd });
  const kq = (await res.json().catch(() => ({}))) as { url?: string; loi?: string };
  if (!res.ok || !kq.url) throw new Error(kq.loi ?? "Tải ảnh thất bại.");
  return kq.url;
}
