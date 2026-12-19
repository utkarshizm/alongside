CREATE TABLE `alongside_messages` (
	`id` text PRIMARY KEY NOT NULL,
	`request` text NOT NULL,
	`sender` text NOT NULL,
	`role` text NOT NULL,
	`body` text NOT NULL,
	`created` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `alongside_messages_request_idx` ON `alongside_messages` (`request`,`created`);--> statement-breakpoint
CREATE TABLE `alongside_partners` (
	`id` text PRIMARY KEY NOT NULL,
	`email` text NOT NULL,
	`name` text NOT NULL,
	`areas` text NOT NULL,
	`categories` text NOT NULL,
	`languages` text NOT NULL,
	`tiers` text NOT NULL,
	`experience` integer NOT NULL,
	`bio` text NOT NULL,
	`status` text NOT NULL,
	`available` integer NOT NULL,
	`created` text NOT NULL,
	`updated` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `alongside_requests` (
	`id` text PRIMARY KEY NOT NULL,
	`customer` text NOT NULL,
	`email` text NOT NULL,
	`name` text NOT NULL,
	`tier` text NOT NULL,
	`category` text NOT NULL,
	`area` text NOT NULL,
	`language` text NOT NULL,
	`start` text NOT NULL,
	`end` text NOT NULL,
	`duration` integer NOT NULL,
	`price` integer NOT NULL,
	`budget` integer NOT NULL,
	`tasks` text NOT NULL,
	`meeting` text NOT NULL,
	`partner` text,
	`preferred` text,
	`status` text NOT NULL,
	`rating` integer,
	`review` text,
	`created` text NOT NULL,
	`updated` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `alongside_customer_idx` ON `alongside_requests` (`customer`);--> statement-breakpoint
CREATE INDEX `alongside_partner_schedule_idx` ON `alongside_requests` (`partner`,`start`,`end`);--> statement-breakpoint
CREATE INDEX `alongside_requests_status_idx` ON `alongside_requests` (`status`);