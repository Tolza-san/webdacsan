CREATE TABLE `so_dia_chi` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`user_id` text NOT NULL,
	`nguoi_nhan` text NOT NULL,
	`sdt` text NOT NULL,
	`tinh_ma` text NOT NULL,
	`tinh_ten` text NOT NULL,
	`xa_ma` text NOT NULL,
	`xa_ten` text NOT NULL,
	`dia_chi_chi_tiet` text NOT NULL,
	`mac_dinh` integer DEFAULT false NOT NULL,
	`tao_luc` integer DEFAULT (unixepoch()) NOT NULL,
	`cap_nhat_luc` integer DEFAULT (unixepoch()) NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `so_dia_chi_user_idx` ON `so_dia_chi` (`user_id`);--> statement-breakpoint
ALTER TABLE `user` ADD `ho_ten` text;--> statement-breakpoint
ALTER TABLE `user` ADD `sdt` text;--> statement-breakpoint
ALTER TABLE `user` ADD `nhan_khuyen_mai` integer DEFAULT false NOT NULL;