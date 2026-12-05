CREATE TABLE `xac_minh_hai_buoc` (
	`user_id` text PRIMARY KEY NOT NULL,
	`khoa_ma_hoa` text NOT NULL,
	`ma_du_phong` text DEFAULT '[]' NOT NULL,
	`buoc_cuoi` integer DEFAULT -1 NOT NULL,
	`bat_luc` integer,
	`tao_luc` integer DEFAULT (unixepoch()) NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
ALTER TABLE `session` ADD `xac_minh_2_buoc_luc` integer;