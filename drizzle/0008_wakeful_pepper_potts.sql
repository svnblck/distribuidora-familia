CREATE TABLE `sale_drafts` (
	`id` text PRIMARY KEY NOT NULL,
	`scope` text NOT NULL,
	`label` text DEFAULT '' NOT NULL,
	`data` text NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	`revision` integer DEFAULT 1 NOT NULL,
	`discarded_at` text
);
