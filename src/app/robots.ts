import type { MetadataRoute } from "next";
import { getEnv } from "@/lib/env";

/** robots.txt (mục 13): chặn các route không lập chỉ mục ở mục 11.1. Ngoài production thì chặn tất cả. */
export default function robots(): MetadataRoute.Robots {
  const env = getEnv();
  if (env.APP_ENV !== "production") return { rules: { userAgent: "*", disallow: "/" } };
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/gio-hang", "/thanh-toan", "/don-hang/", "/tra-cuu-don", "/tai-khoan", "/admin", "/dev", "/api/"],
    },
    sitemap: `${env.APP_URL}/sitemap.xml`,
  };
}
