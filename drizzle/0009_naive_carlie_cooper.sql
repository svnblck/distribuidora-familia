ALTER TABLE `sales` ADD `label` text DEFAULT '' NOT NULL;--> statement-breakpoint
CREATE INDEX `sales_history_idx` ON `sales` (`kind`,`created_at`,`id`);