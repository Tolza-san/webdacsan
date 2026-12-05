import "server-only";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { put } from "@vercel/blob";
import type { Env } from "@/lib/env";

/**
 * Lưu ảnh đã kiểm tra (mục 13): có Vercel Blob thì lưu lên đó, không thì ghi vào
 * `public/uploads` (chỉ hợp với local/dev: thư mục bị .gitignore và `next start` chỉ phục vụ file có
 * sẵn lúc build). Tên tệp ngẫu nhiên, không lấy từ tên người dùng gửi lên.
 *
 * Hai cách xác thực Blob: `BLOB_READ_WRITE_TOKEN` (store kiểu cũ), hoặc `BLOB_STORE_ID` (store nối
 * project kiểu mới): thư viện tự lấy token OIDC của Vercel lúc chạy, không cần token cố định.
 * Store phải là **Public**: ảnh sản phẩm hiện công khai trên cửa hàng.
 */
export async function luuAnh(
  noiDung: Uint8Array,
  loai: string,
  duoi: string,
  env: Pick<Env, "BLOB_READ_WRITE_TOKEN" | "BLOB_STORE_ID">,
): Promise<string> {
  const ten = `${crypto.randomUUID()}.${duoi}`;
  if (env.BLOB_READ_WRITE_TOKEN || env.BLOB_STORE_ID) {
    const { url } = await put(`anh/${ten}`, Buffer.from(noiDung), {
      access: "public",
      contentType: loai,
      // Không truyền token khi dùng BLOB_STORE_ID: thư viện tự dùng OIDC.
      token: env.BLOB_READ_WRITE_TOKEN,
      cacheControlMaxAge: 60 * 60 * 24 * 365,
    });
    return url;
  }
  const thuMuc = path.join(process.cwd(), "public", "uploads");
  await mkdir(thuMuc, { recursive: true });
  await writeFile(path.join(thuMuc, ten), noiDung);
  return `/uploads/${ten}`;
}
