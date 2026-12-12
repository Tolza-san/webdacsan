<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## Phân vai skill UI/UX

- **Nguồn chuẩn về hình ảnh**: token trong `src/app/globals.css` và ticket "Thương hiệu & hình ảnh" (`.scratch/web-dac-san/issues/18-thuong-hieu-hinh-anh.md`). Không đổi màu/font theo gợi ý của skill.
- **ui-ux-pro-max**: chỉ dùng để soát UX (checklist ưu tiên 1–9, `--domain ux`) và hướng dẫn stack (`--stack nextjs`, `--stack shadcn`). **Không** chạy `--design-system` trong repo này. Ngoại lệ: ảnh giữ chỗ dùng emoji là chủ ý, không tính là lỗi "emoji làm icon".
- **prototype**: dựng phương án giao diện thô để duyệt.
- **a11y-architect**: soát khả năng truy cập sau mỗi thay đổi giao diện lớn.
- **dataviz**: chỉ dùng cho biểu đồ (ví dụ trang thống kê admin).
- Trang admin dùng theme shadcn mặc định; không áp bộ nhận diện bán hàng vào đó.
