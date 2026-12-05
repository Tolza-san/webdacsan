CREATE TABLE `ban_ghi_dong_y` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`loai` text NOT NULL,
	`phien_ban_chinh_sach_id` integer,
	`dong_y` integer NOT NULL,
	`don_id` integer,
	`user_id` text,
	`email` text NOT NULL,
	`sdt` text NOT NULL,
	`thoi_diem` integer DEFAULT (unixepoch()) NOT NULL,
	`ip` text,
	`user_agent` text,
	FOREIGN KEY (`phien_ban_chinh_sach_id`) REFERENCES `phien_ban_chinh_sach`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`don_id`) REFERENCES `don_hang`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `don_hang` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`ma_don` text NOT NULL,
	`token` text NOT NULL,
	`user_id` text,
	`ho_ten` text NOT NULL,
	`sdt` text NOT NULL,
	`email` text NOT NULL,
	`tinh_ma` text NOT NULL,
	`tinh_ten` text NOT NULL,
	`xa_ma` text NOT NULL,
	`xa_ten` text NOT NULL,
	`dia_chi_chi_tiet` text NOT NULL,
	`ghi_chu` text,
	`phuong_thuc` text NOT NULL,
	`trang_thai_don` text DEFAULT 'cho_xac_nhan' NOT NULL,
	`trang_thai_thanh_toan` text DEFAULT 'chua_thanh_toan' NOT NULL,
	`can_kiem_tra` integer DEFAULT false NOT NULL,
	`tien_hang` integer NOT NULL,
	`ma_giam_gia` text,
	`tien_giam` integer DEFAULT 0 NOT NULL,
	`phi_ship` integer NOT NULL,
	`vung_giao` text NOT NULL,
	`can_nang_tinh_phi_gram` integer NOT NULL,
	`tong_tien` integer NOT NULL,
	`tai_khoan_nhan` text,
	`han_thanh_toan` integer,
	`ngay_thanh_toan` integer,
	`hang_van_chuyen` text,
	`ma_van_don` text,
	`so_tien_hoan` integer,
	`ghi_chu_hoan` text,
	`tao_luc` integer DEFAULT (unixepoch()) NOT NULL,
	`cap_nhat_luc` integer DEFAULT (unixepoch()) NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `don_hang_ma_don_unique` ON `don_hang` (`ma_don`);--> statement-breakpoint
CREATE UNIQUE INDEX `don_hang_token_unique` ON `don_hang` (`token`);--> statement-breakpoint
CREATE INDEX `don_hang_sdt_idx` ON `don_hang` (`sdt`);--> statement-breakpoint
CREATE INDEX `don_hang_email_idx` ON `don_hang` (`email`);--> statement-breakpoint
CREATE TABLE `dong_don` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`don_id` integer NOT NULL,
	`loai` text NOT NULL,
	`quy_cach_id` integer,
	`hop_qua_id` integer,
	`ten` text NOT NULL,
	`ten_quy_cach` text,
	`don_gia` integer NOT NULL,
	`so_luong` integer NOT NULL,
	`can_nang_gram` integer NOT NULL,
	`thanh_phan` text,
	FOREIGN KEY (`don_id`) REFERENCES `don_hang`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`quy_cach_id`) REFERENCES `quy_cach`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`hop_qua_id`) REFERENCES `hop_qua`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `dong_don_idx` ON `dong_don` (`don_id`);--> statement-breakpoint
CREATE TABLE `log_thong_bao` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`su_kien` text NOT NULL,
	`kenh` text NOT NULL,
	`nguoi_nhan` text NOT NULL,
	`don_id` integer,
	`trang_thai` text NOT NULL,
	`tieu_de` text,
	`noi_dung` text NOT NULL,
	`noi_dung_text` text,
	`loi` text,
	`tao_luc` integer DEFAULT (unixepoch()) NOT NULL,
	FOREIGN KEY (`don_id`) REFERENCES `don_hang`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `log_thong_bao_uq` ON `log_thong_bao` (`su_kien`,`kenh`,`don_id`);--> statement-breakpoint
CREATE TABLE `nhat_ky_don` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`don_id` integer NOT NULL,
	`thoi_diem` integer DEFAULT (unixepoch()) NOT NULL,
	`nguoi_lam` text NOT NULL,
	`loai` text NOT NULL,
	`tu` text,
	`den` text,
	`ly_do` text,
	FOREIGN KEY (`don_id`) REFERENCES `don_hang`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `nhat_ky_don_idx` ON `nhat_ky_don` (`don_id`);