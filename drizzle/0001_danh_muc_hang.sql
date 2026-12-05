CREATE TABLE `anh_dac_san` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`dac_san_id` integer NOT NULL,
	`url` text NOT NULL,
	`alt` text NOT NULL,
	`thu_tu` integer DEFAULT 0 NOT NULL,
	FOREIGN KEY (`dac_san_id`) REFERENCES `dac_san`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `anh_dac_san_idx` ON `anh_dac_san` (`dac_san_id`);--> statement-breakpoint
CREATE TABLE `anh_hop_qua` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`hop_qua_id` integer NOT NULL,
	`url` text NOT NULL,
	`alt` text NOT NULL,
	`thu_tu` integer DEFAULT 0 NOT NULL,
	FOREIGN KEY (`hop_qua_id`) REFERENCES `hop_qua`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `anh_hop_qua_idx` ON `anh_hop_qua` (`hop_qua_id`);--> statement-breakpoint
CREATE TABLE `dac_san` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`slug` text NOT NULL,
	`ten` text NOT NULL,
	`dia_danh_id` integer NOT NULL,
	`danh_muc_id` integer NOT NULL,
	`cau_chuyen` text NOT NULL,
	`trang_thai` text DEFAULT 'an' NOT NULL,
	`thu_tu` integer DEFAULT 0 NOT NULL,
	`nhan_ten_hang_hoa` text NOT NULL,
	`nhan_thanh_phan` text NOT NULL,
	`nhan_xuat_xu` text NOT NULL,
	`nhan_don_vi_chiu_trach_nhiem` text NOT NULL,
	`nhan_dia_chi_don_vi` text NOT NULL,
	`nhan_han_su_dung` text NOT NULL,
	`nhan_huong_dan_su_dung` text NOT NULL,
	`nhan_huong_dan_bao_quan` text NOT NULL,
	`nhan_canh_bao` text,
	`nhan_thong_tin_dinh_duong` text,
	`nhan_so_tu_cong_bo` text,
	`seo_title` text,
	`seo_desc` text,
	`tao_luc` integer DEFAULT (unixepoch()) NOT NULL,
	`cap_nhat_luc` integer DEFAULT (unixepoch()) NOT NULL,
	FOREIGN KEY (`dia_danh_id`) REFERENCES `dia_danh`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`danh_muc_id`) REFERENCES `danh_muc`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `dac_san_slug_unique` ON `dac_san` (`slug`);--> statement-breakpoint
CREATE INDEX `dac_san_danh_muc_idx` ON `dac_san` (`danh_muc_id`);--> statement-breakpoint
CREATE INDEX `dac_san_dia_danh_idx` ON `dac_san` (`dia_danh_id`);--> statement-breakpoint
CREATE TABLE `danh_muc` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`slug` text NOT NULL,
	`ten` text NOT NULL,
	`thu_tu` integer DEFAULT 0 NOT NULL,
	`seo_title` text,
	`seo_desc` text,
	`tao_luc` integer DEFAULT (unixepoch()) NOT NULL,
	`cap_nhat_luc` integer DEFAULT (unixepoch()) NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `danh_muc_slug_unique` ON `danh_muc` (`slug`);--> statement-breakpoint
CREATE TABLE `dia_danh` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`slug` text NOT NULL,
	`ten` text NOT NULL,
	`mien` text NOT NULL,
	`mo_ta_ngan` text NOT NULL,
	`gioi_thieu` text NOT NULL,
	`anh_bia` text NOT NULL,
	`thu_tu` integer DEFAULT 0 NOT NULL,
	`seo_title` text,
	`seo_desc` text,
	`tao_luc` integer DEFAULT (unixepoch()) NOT NULL,
	`cap_nhat_luc` integer DEFAULT (unixepoch()) NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `dia_danh_slug_unique` ON `dia_danh` (`slug`);--> statement-breakpoint
CREATE TABLE `hop_qua` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`slug` text NOT NULL,
	`ten` text NOT NULL,
	`mo_ta` text NOT NULL,
	`phan_tram_giam` integer DEFAULT 0 NOT NULL,
	`can_nang_vo_gram` integer DEFAULT 0 NOT NULL,
	`trang_thai` text DEFAULT 'an' NOT NULL,
	`noi_bat` integer DEFAULT false NOT NULL,
	`seo_title` text,
	`seo_desc` text,
	`tao_luc` integer DEFAULT (unixepoch()) NOT NULL,
	`cap_nhat_luc` integer DEFAULT (unixepoch()) NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `hop_qua_slug_unique` ON `hop_qua` (`slug`);--> statement-breakpoint
CREATE TABLE `phien_ban_chinh_sach` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`trang` text NOT NULL,
	`so_phien_ban` integer NOT NULL,
	`ngay_hieu_luc` integer NOT NULL,
	`noi_dung` text NOT NULL,
	`tao_luc` integer DEFAULT (unixepoch()) NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `phien_ban_chinh_sach_uq` ON `phien_ban_chinh_sach` (`trang`,`so_phien_ban`);--> statement-breakpoint
CREATE TABLE `quy_cach` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`dac_san_id` integer NOT NULL,
	`ten` text NOT NULL,
	`slug` text NOT NULL,
	`khoi_luong_tinh` text NOT NULL,
	`gia_ban` integer NOT NULL,
	`gia_goc` integer,
	`can_nang_gram` integer NOT NULL,
	`ton_kho` integer DEFAULT 0 NOT NULL,
	`anh` text,
	`trang_thai` text DEFAULT 'dang_ban' NOT NULL,
	`thu_tu` integer DEFAULT 0 NOT NULL,
	`tao_luc` integer DEFAULT (unixepoch()) NOT NULL,
	`cap_nhat_luc` integer DEFAULT (unixepoch()) NOT NULL,
	FOREIGN KEY (`dac_san_id`) REFERENCES `dac_san`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `quy_cach_slug_uq` ON `quy_cach` (`dac_san_id`,`slug`);--> statement-breakpoint
CREATE TABLE `slug_cu` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`loai` text NOT NULL,
	`slug_cu` text NOT NULL,
	`doi_tuong_id` integer NOT NULL,
	`tao_luc` integer DEFAULT (unixepoch()) NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `slug_cu_uq` ON `slug_cu` (`loai`,`slug_cu`);--> statement-breakpoint
CREATE TABLE `thanh_phan_hop_qua` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`hop_qua_id` integer NOT NULL,
	`quy_cach_id` integer NOT NULL,
	`so_luong` integer NOT NULL,
	FOREIGN KEY (`hop_qua_id`) REFERENCES `hop_qua`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`quy_cach_id`) REFERENCES `quy_cach`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `thanh_phan_hop_qua_uq` ON `thanh_phan_hop_qua` (`hop_qua_id`,`quy_cach_id`);--> statement-breakpoint
ALTER TABLE `cau_hinh_cua_hang` ADD `phap_ly_ten_chu_the` text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `cau_hinh_cua_hang` ADD `phap_ly_dia_chi` text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `cau_hinh_cua_hang` ADD `phap_ly_nguoi_dai_dien` text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `cau_hinh_cua_hang` ADD `phap_ly_so_dkkd` text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `cau_hinh_cua_hang` ADD `phap_ly_ngay_cap_dkkd` text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `cau_hinh_cua_hang` ADD `phap_ly_noi_cap_dkkd` text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `cau_hinh_cua_hang` ADD `phap_ly_mst` text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `cau_hinh_cua_hang` ADD `phap_ly_sdt` text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `cau_hinh_cua_hang` ADD `phap_ly_email` text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `cau_hinh_cua_hang` ADD `phap_ly_link_thong_bao` text;--> statement-breakpoint
ALTER TABLE `cau_hinh_cua_hang` ADD `phap_ly_anh_thong_bao` text;--> statement-breakpoint
ALTER TABLE `cau_hinh_cua_hang` ADD `thong_bao_tat_nhan_don` text DEFAULT 'Cửa hàng sắp mở bán' NOT NULL;--> statement-breakpoint
ALTER TABLE `cau_hinh_cua_hang` ADD `tinh_gui_ma` text DEFAULT '79' NOT NULL;--> statement-breakpoint
ALTER TABLE `cau_hinh_cua_hang` ADD `bang_phi_ship` text DEFAULT '{"noi_tinh":{"giaNen":20000,"giaMoi500g":3000},"noi_mien":{"giaNen":30000,"giaMoi500g":4000},"lien_mien":{"giaNen":35000,"giaMoi500g":5000}}' NOT NULL;--> statement-breakpoint
ALTER TABLE `cau_hinh_cua_hang` ADD `can_nang_dong_goi_gram` integer DEFAULT 200 NOT NULL;--> statement-breakpoint
ALTER TABLE `cau_hinh_cua_hang` ADD `nguong_mien_phi` integer DEFAULT 500000;--> statement-breakpoint
ALTER TABLE `cau_hinh_cua_hang` ADD `gioi_han_can_nang_gram` integer DEFAULT 20000 NOT NULL;--> statement-breakpoint
ALTER TABLE `cau_hinh_cua_hang` ADD `nguong_sap_het` integer DEFAULT 5 NOT NULL;