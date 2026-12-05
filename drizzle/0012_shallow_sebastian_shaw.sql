CREATE TABLE `ze_lab_cash` (
	`day` text PRIMARY KEY NOT NULL,
	`amount` integer NOT NULL,
	`revision` integer DEFAULT 1 NOT NULL
);
--> statement-breakpoint
CREATE TABLE `ze_lab_closings` (
	`id` text PRIMARY KEY NOT NULL,
	`day` text NOT NULL,
	`rider_id` text NOT NULL,
	`debit` integer,
	`credit` integer,
	`revision` integer DEFAULT 1 NOT NULL,
	FOREIGN KEY (`rider_id`) REFERENCES `ze_lab_riders`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `ze_lab_entries` (
	`id` text PRIMARY KEY NOT NULL,
	`day` text NOT NULL,
	`origin` text NOT NULL,
	`reference` text NOT NULL,
	`reference_key` text NOT NULL,
	`mode` text NOT NULL,
	`rider_id` text,
	`status` text NOT NULL,
	`payment` text NOT NULL,
	`amount` integer NOT NULL,
	`notes` text DEFAULT '' NOT NULL,
	`revision` integer DEFAULT 1 NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`rider_id`) REFERENCES `ze_lab_riders`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `ze_lab_entries_reference_key_unique` ON `ze_lab_entries` (`reference_key`);--> statement-breakpoint
CREATE INDEX `ze_lab_entries_day_idx` ON `ze_lab_entries` (`day`);--> statement-breakpoint
CREATE TABLE `ze_lab_riders` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`name_key` text NOT NULL,
	`active` integer DEFAULT 1 NOT NULL,
	`revision` integer DEFAULT 1 NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `ze_lab_riders_name_key_unique` ON `ze_lab_riders` (`name_key`);