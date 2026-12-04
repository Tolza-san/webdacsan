CREATE TABLE `giao_dich_chuyen_khoan` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`id_giao_dich` text NOT NULL,
	`so_tien` integer NOT NULL,
	`noi_dung` text NOT NULL,
	`thoi_diem` integer NOT NULL,
	`du_lieu_tho` text NOT NULL,
	`don_id` integer,
	`ket_qua` text NOT NULL,
	`ghi_chu` text,
	`tao_luc` integer DEFAULT (unixepoch()) NOT NULL,
	FOREIGN KEY (`don_id`) REFERENCES `don_hang`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `giao_dich_chuyen_khoan_id_giao_dich_unique` ON `giao_dich_chuyen_khoan` (`id_giao_dich`);--> statement-breakpoint
CREATE INDEX `giao_dich_don_idx` ON `giao_dich_chuyen_khoan` (`don_id`);--> statement-breakpoint
CREATE INDEX `giao_dich_ket_qua_idx` ON `giao_dich_chuyen_khoan` (`ket_qua`);--> statement-breakpoint
ALTER TABLE `cau_hinh_cua_hang` ADD `ngan_hang_bin` text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `cau_hinh_cua_hang` ADD `ngan_hang_ten` text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `cau_hinh_cua_hang` ADD `so_tai_khoan` text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `cau_hinh_cua_hang` ADD `ten_chu_tai_khoan` text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `cau_hinh_cua_hang` ADD `han_thanh_toan_gio` integer DEFAULT 24 NOT NULL;