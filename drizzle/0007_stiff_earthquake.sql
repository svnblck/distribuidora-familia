ALTER TABLE `sales` ADD `channel` text DEFAULT 'counter' NOT NULL;--> statement-breakpoint
ALTER TABLE `sales` ADD `customer_name` text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `sales` ADD `address` text DEFAULT '' NOT NULL;
--> statement-breakpoint
UPDATE sales SET channel='delivery' WHERE delivery LIKE 'Entrega:%';
