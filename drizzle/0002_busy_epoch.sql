CREATE TABLE `sales` (
	`id` text PRIMARY KEY NOT NULL,
	`created_at` text NOT NULL,
	`subtotal` integer NOT NULL,
	`freight` integer NOT NULL,
	`total` integer NOT NULL,
	`items` text NOT NULL,
	`payment` text NOT NULL,
	`received` integer,
	`delivery` text NOT NULL,
	`notes` text DEFAULT '' NOT NULL
);
