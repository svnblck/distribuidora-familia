CREATE TABLE `ze_payment_methods` (
	`id` text PRIMARY KEY NOT NULL,
	`label` text NOT NULL,
	`label_key` text NOT NULL,
	`kind` text NOT NULL,
	`active` integer DEFAULT 1 NOT NULL,
	`revision` integer DEFAULT 1 NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `ze_payment_methods_label_key_unique` ON `ze_payment_methods` (`label_key`);
