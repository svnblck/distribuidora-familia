CREATE TABLE app_users(id TEXT PRIMARY KEY NOT NULL,email TEXT NOT NULL UNIQUE COLLATE NOCASE,name TEXT NOT NULL,password_hash TEXT NOT NULL,role TEXT NOT NULL CHECK(role IN ('admin','staff')),active INTEGER NOT NULL DEFAULT 1,created_at TEXT NOT NULL);
--> statement-breakpoint
CREATE TABLE app_sessions(token_hash TEXT PRIMARY KEY NOT NULL,user_id TEXT NOT NULL REFERENCES app_users(id) ON DELETE CASCADE,created_at INTEGER NOT NULL,last_seen INTEGER NOT NULL,expires_at INTEGER NOT NULL);
--> statement-breakpoint
CREATE INDEX app_sessions_user ON app_sessions(user_id);
--> statement-breakpoint
CREATE TABLE app_login_attempts(key TEXT PRIMARY KEY NOT NULL,attempts INTEGER NOT NULL,bucket INTEGER NOT NULL);
