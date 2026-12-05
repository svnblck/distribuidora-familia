CREATE TABLE `ze_accounts` (
	`id` text PRIMARY KEY NOT NULL,
	`label` text NOT NULL,
	`label_key` text NOT NULL,
	`active` integer DEFAULT 1 NOT NULL,
	`vault` text NOT NULL,
	`revision` integer DEFAULT 1 NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `ze_accounts_label_key_unique` ON `ze_accounts` (`label_key`);--> statement-breakpoint
CREATE TABLE `ze_delivery_cash` (
	`day` text PRIMARY KEY NOT NULL,
	`amount` integer NOT NULL,
	`revision` integer DEFAULT 1 NOT NULL
);
--> statement-breakpoint
ALTER TABLE `ze_lab_closings` ADD `scope` text DEFAULT 'test' NOT NULL;--> statement-breakpoint
ALTER TABLE `ze_lab_entries` ADD `scope` text DEFAULT 'test' NOT NULL;--> statement-breakpoint
ALTER TABLE `ze_lab_entries` ADD `account_id` text;--> statement-breakpoint
ALTER TABLE `ze_lab_riders` ADD `phone` text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `ze_lab_riders` ADD `vehicle` text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `ze_lab_riders` ADD `plate` text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `ze_lab_riders` ADD `notes` text DEFAULT '' NOT NULL;