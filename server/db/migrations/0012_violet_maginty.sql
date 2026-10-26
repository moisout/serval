ALTER TABLE `exercises` ADD `tts_model` text DEFAULT 'chirp3-hd-leda' NOT NULL;--> statement-breakpoint
ALTER TABLE `exercises` ADD `tts_speaking_rate` real DEFAULT 0.85 NOT NULL;--> statement-breakpoint
ALTER TABLE `exercises` ADD `tts_pause` text DEFAULT 'medium' NOT NULL;--> statement-breakpoint
ALTER TABLE `users` ADD `tts_model` text;--> statement-breakpoint
ALTER TABLE `users` ADD `tts_speaking_rate` real;--> statement-breakpoint
ALTER TABLE `users` ADD `tts_pause` text;