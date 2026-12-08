CREATE TABLE collections (owner_hash TEXT NOT NULL, piece_id TEXT NOT NULL, collected_at INTEGER NOT NULL, PRIMARY KEY(owner_hash, piece_id));
