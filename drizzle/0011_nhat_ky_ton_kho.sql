CREATE TABLE `nhat_ky_ton_kho` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`quy_cach_id` integer NOT NULL,
	`thoi_diem` integer NOT NULL,
	`nguoi_lam` text NOT NULL,
	`so_cu` integer NOT NULL,
	`so_moi` integer NOT NULL,
	`ly_do` text NOT NULL,
	`don_id` integer,
	`ghi_chu` text,
	FOREIGN KEY (`quy_cach_id`) REFERENCES `quy_cach`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`don_id`) REFERENCES `don_hang`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE INDEX `nhat_ky_ton_kho_qc_idx` ON `nhat_ky_ton_kho` (`quy_cach_id`,`thoi_diem`);