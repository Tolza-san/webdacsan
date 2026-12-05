CREATE TABLE `cau_hinh_cua_hang` (
	`id` integer PRIMARY KEY NOT NULL,
	`ten_cua_hang` text NOT NULL,
	`khau_hieu` text NOT NULL,
	`nhan_don` integer DEFAULT true NOT NULL,
	`cap_nhat_luc` integer DEFAULT (unixepoch()) NOT NULL
);
