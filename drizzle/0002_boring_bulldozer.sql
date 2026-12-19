CREATE TABLE `alongside_support` (
	`id` text PRIMARY KEY NOT NULL,
	`owner` text NOT NULL,
	`email` text NOT NULL,
	`topic` text NOT NULL,
	`body` text NOT NULL,
	`status` text NOT NULL,
	`response` text,
	`created` text NOT NULL,
	`updated` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `alongside_support_owner_idx` ON `alongside_support` (`owner`);--> statement-breakpoint
CREATE INDEX `alongside_support_status_idx` ON `alongside_support` (`status`);