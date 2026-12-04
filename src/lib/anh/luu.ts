import "server-only";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { put } from "@vercel/blob";
import type { Env } from "@/lib/env";

/**
 * Lưu ảnh đã kiểm tra (mục 13): có `BLOB_READ_WRITE_TOKEN` thì lên Vercel Blob, không thì ghi vào
 * `public/uploads` (chỉ hợp với local/dev: thư mục bị .gitignore và `next start` chỉ phục vụ file có
 * sẵn lúc build). Tên tệp ngẫu nhiên, không lấy từ tên người dùng gửi lên.
 */
export async function luuAnh(
  noiDung: Uint8Array,
  loai: string,
  duoi: string,
  env: Pick<Env, "BLOB_READ_WRITE_TOKEN">,
): Promise<string> {
  const ten = `${crypto.randomUUID()}.${duoi}`;
  if (env.BLOB_READ_WRITE_TOKEN) {
    const { url } = await put(`anh/${ten}`, Buffer.from(noiDung), {
      access: "public",
      contentType: loai,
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
