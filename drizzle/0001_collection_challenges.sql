CREATE TABLE collection_challenges (id TEXT PRIMARY KEY, owner_hash TEXT NOT NULL, piece_id TEXT NOT NULL, expires_at INTEGER NOT NULL, created_at INTEGER NOT NULL, used_at INTEGER, request_id TEXT);
