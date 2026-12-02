CREATE TABLE `daily_pack` (
	`date` text PRIMARY KEY NOT NULL,
	`cards_json` text NOT NULL,
	`pack_json` text NOT NULL,
	`generated_at` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `daily_stat` (
	`date` text PRIMARY KEY NOT NULL,
	`new_words` integer DEFAULT 0 NOT NULL,
	`reviews` integer DEFAULT 0 NOT NULL,
	`seconds` integer DEFAULT 0 NOT NULL,
	`xp` integer DEFAULT 0 NOT NULL,
	`goal_met` integer DEFAULT false NOT NULL,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `dialog_completion` (
	`dialog_id` text NOT NULL,
	`completed_at` text NOT NULL,
	`quiz_correct` integer DEFAULT 0 NOT NULL,
	PRIMARY KEY(`dialog_id`, `completed_at`)
);
--> statement-breakpoint
CREATE TABLE `favorite` (
	`word_id` text PRIMARY KEY NOT NULL,
	`created_at` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `game_session` (
	`id` text PRIMARY KEY NOT NULL,
	`type` text NOT NULL,
	`score` integer NOT NULL,
	`correct` integer NOT NULL,
	`wrong` integer NOT NULL,
	`duration_ms` integer NOT NULL,
	`started_at` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `profile` (
	`id` text PRIMARY KEY NOT NULL,
	`level` text NOT NULL,
	`goal` text NOT NULL,
	`daily_new_words` integer NOT NULL,
	`focus_category_ids` text DEFAULT '[]' NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `review_log` (
	`id` text PRIMARY KEY NOT NULL,
	`word_id` text NOT NULL,
	`rating` text,
	`source` text NOT NULL,
	`event` text NOT NULL,
	`elapsed_ms` integer DEFAULT 0 NOT NULL,
	`reviewed_at` text NOT NULL,
	`day` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `log_word_idx` ON `review_log` (`word_id`);--> statement-breakpoint
CREATE INDEX `log_day_idx` ON `review_log` (`day`);--> statement-breakpoint
CREATE INDEX `log_event_idx` ON `review_log` (`event`);--> statement-breakpoint
CREATE TABLE `streak` (
	`id` integer PRIMARY KEY NOT NULL,
	`current` integer DEFAULT 0 NOT NULL,
	`longest` integer DEFAULT 0 NOT NULL,
	`last_active_date` text,
	`freezes` integer DEFAULT 0 NOT NULL,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `user_badge` (
	`badge_id` text PRIMARY KEY NOT NULL,
	`earned_at` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `word_progress` (
	`word_id` text PRIMARY KEY NOT NULL,
	`state` text NOT NULL,
	`due` text,
	`stability` real DEFAULT 0 NOT NULL,
	`stability_fast` real DEFAULT 0 NOT NULL,
	`difficulty` real DEFAULT 0 NOT NULL,
	`reps` integer DEFAULT 0 NOT NULL,
	`lapses` integer DEFAULT 0 NOT NULL,
	`learning_step` integer DEFAULT 0 NOT NULL,
	`scheduled_days` real DEFAULT 0 NOT NULL,
	`last_review` text,
	`first_seen` text,
	`mastered_at` text,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `progress_due_idx` ON `word_progress` (`due`);--> statement-breakpoint
CREATE INDEX `progress_state_idx` ON `word_progress` (`state`);