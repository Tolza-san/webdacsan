ALTER TABLE `don_hang` ADD `ma_yeu_cau` text;--> statement-breakpoint
CREATE UNIQUE INDEX `don_hang_ma_yeu_cau_unique` ON `don_hang` (`ma_yeu_cau`);