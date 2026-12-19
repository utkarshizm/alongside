CREATE TABLE `bookings` (
	`id` text PRIMARY KEY NOT NULL,
	`owner` text NOT NULL,
	`expert` text NOT NULL,
	`tier` text NOT NULL,
	`occasion` text NOT NULL,
	`area` text NOT NULL,
	`language` text NOT NULL,
	`start` text NOT NULL,
	`end` text NOT NULL,
	`duration` integer NOT NULL,
	`price` integer NOT NULL,
	`tasks` text NOT NULL,
	`meeting` text NOT NULL,
	`status` text NOT NULL,
	`rating` integer,
	`created` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `booking_owner_idx` ON `bookings` (`owner`);--> statement-breakpoint
CREATE INDEX `booking_schedule_idx` ON `bookings` (`owner`,`expert`,`start`,`end`);