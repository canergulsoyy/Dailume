CREATE TABLE `badges_def` (
	`id` text PRIMARY KEY NOT NULL,
	`slug` text NOT NULL,
	`name_tr` text NOT NULL,
	`description_tr` text NOT NULL,
	`rule_json` text NOT NULL,
	`icon` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `badges_def_slug_unique` ON `badges_def` (`slug`);--> statement-breakpoint
CREATE TABLE `categories` (
	`id` text PRIMARY KEY NOT NULL,
	`slug` text NOT NULL,
	`name_tr` text NOT NULL,
	`icon` text NOT NULL,
	`color` text NOT NULL,
	`order` integer NOT NULL,
	`level_min` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `categories_slug_unique` ON `categories` (`slug`);--> statement-breakpoint
CREATE TABLE `content_meta` (
	`version` integer NOT NULL,
	`built_at` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `dialog_lines` (
	`id` text PRIMARY KEY NOT NULL,
	`dialog_id` text NOT NULL,
	`order` integer NOT NULL,
	`speaker` text NOT NULL,
	`text_en` text NOT NULL,
	`text_tr` text NOT NULL,
	`tr_pronunciation` text NOT NULL,
	`audio` text,
	`start_ms` integer,
	`end_ms` integer
);
--> statement-breakpoint
CREATE INDEX `lines_dialog_idx` ON `dialog_lines` (`dialog_id`,`order`);--> statement-breakpoint
CREATE TABLE `dialog_questions` (
	`id` text PRIMARY KEY NOT NULL,
	`dialog_id` text NOT NULL,
	`order` integer NOT NULL,
	`prompt_tr` text NOT NULL,
	`options` text NOT NULL,
	`answer_index` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `dialogs` (
	`id` text PRIMARY KEY NOT NULL,
	`title_tr` text NOT NULL,
	`scene` text NOT NULL,
	`level` text NOT NULL,
	`category_id` text NOT NULL,
	`duration_sec` integer NOT NULL,
	`audio` text
);
--> statement-breakpoint
CREATE TABLE `sentences` (
	`id` text PRIMARY KEY NOT NULL,
	`text_en` text NOT NULL,
	`text_tr` text NOT NULL,
	`tr_pronunciation` text NOT NULL,
	`level` text NOT NULL,
	`audio` text,
	`word_ids` text NOT NULL,
	`alt_en` text
);
--> statement-breakpoint
CREATE TABLE `word_senses` (
	`id` text PRIMARY KEY NOT NULL,
	`word_id` text NOT NULL,
	`meaning_tr` text NOT NULL,
	`example_en` text NOT NULL,
	`example_tr` text NOT NULL,
	`order` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `senses_word_idx` ON `word_senses` (`word_id`);--> statement-breakpoint
CREATE TABLE `words` (
	`id` text PRIMARY KEY NOT NULL,
	`headword` text NOT NULL,
	`pos` text NOT NULL,
	`level` text NOT NULL,
	`category_id` text NOT NULL,
	`frequency_rank` integer NOT NULL,
	`ipa_us` text NOT NULL,
	`ipa_uk` text NOT NULL,
	`tr_pronunciation` text NOT NULL,
	`meaning_tr` text NOT NULL,
	`meaning_en` text NOT NULL,
	`notes_tr` text,
	`audio_us` text,
	`audio_uk` text
);
--> statement-breakpoint
CREATE INDEX `words_level_idx` ON `words` (`level`,`frequency_rank`);--> statement-breakpoint
CREATE INDEX `words_category_idx` ON `words` (`category_id`);