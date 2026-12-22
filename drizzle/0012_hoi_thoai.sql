CREATE TABLE `hoi_thoai` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`ma_bam` text NOT NULL,
	`user_id` text,
	`lien_he` text,
	`tin_cuoi_luc` integer NOT NULL,
	`admin_da_xem_den` integer DEFAULT 0 NOT NULL,
	`tao_luc` integer DEFAULT (unixepoch()) NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE UNIQUE INDEX `hoi_thoai_ma_bam_unique` ON `hoi_thoai` (`ma_bam`);--> statement-breakpoint
CREATE INDEX `hoi_thoai_user_idx` ON `hoi_thoai` (`user_id`);--> statement-breakpoint
CREATE INDEX `hoi_thoai_tin_cuoi_idx` ON `hoi_thoai` (`tin_cuoi_luc`);--> statement-breakpoint
CREATE TABLE `tin_nhan` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`hoi_thoai_id` integer NOT NULL,
	`tu` text NOT NULL,
	`noi_dung` text NOT NULL,
	`luc` integer NOT NULL,
	FOREIGN KEY (`hoi_thoai_id`) REFERENCES `hoi_thoai`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `tin_nhan_hoi_thoai_idx` ON `tin_nhan` (`hoi_thoai_id`,`id`);--> statement-breakpoint
ALTER TABLE `cau_hinh_cua_hang` ADD `bat_chat` integer DEFAULT false NOT NULL;