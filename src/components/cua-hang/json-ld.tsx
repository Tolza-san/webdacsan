import { chuoiJsonLd } from "@/lib/seo/json-ld";

/** Nhúng dữ liệu có cấu trúc (mục 13). Thẻ `<script>` thường, không dùng next/script (theo hướng dẫn JSON-LD của Next). */
export function JsonLd({ data }: { data: Record<string, unknown> | Record<string, unknown>[] }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: chuoiJsonLd(data) }} />;
}
