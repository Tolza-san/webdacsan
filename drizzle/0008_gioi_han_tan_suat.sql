CREATE TABLE `luot_tan_suat` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`khoa` text NOT NULL,
	`luc` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `luot_tan_suat_khoa_luc_idx` ON `luot_tan_suat` (`khoa`,`luc`);