CREATE TABLE `ma_giam_gia` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`ma` text NOT NULL,
	`loai` text NOT NULL,
	`gia_tri` integer DEFAULT 0 NOT NULL,
	`muc_tran` integer,
	`don_toi_thieu` integer,
	`bat_dau` integer,
	`ket_thuc` integer,
	`tong_luot_toi_da` integer,
	`moi_sdt_mot_lan` integer DEFAULT false NOT NULL,
	`trang_thai` text DEFAULT 'bat' NOT NULL,
	`da_dung` integer DEFAULT 0 NOT NULL,
	`tao_luc` integer DEFAULT (unixepoch()) NOT NULL,
	`cap_nhat_luc` integer DEFAULT (unixepoch()) NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `ma_giam_gia_ma_unique` ON `ma_giam_gia` (`ma`);