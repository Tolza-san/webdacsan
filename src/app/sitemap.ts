import type { MetadataRoute } from "next";
import { layDanhMucHang } from "@/lib/doc-du-lieu";
import { getEnv } from "@/lib/env";
import { dungSitemap } from "@/lib/seo-slug/sitemap";

/** sitemap.xml tự sinh từ danh mục hàng (đã cache, làm mới khi admin sửa). */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  return dungSitemap(await layDanhMucHang(), getEnv().APP_URL);
}
