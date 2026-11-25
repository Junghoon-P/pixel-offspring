CREATE TABLE evolution_players (
  owner_id TEXT PRIMARY KEY REFERENCES sessions(id) ON DELETE CASCADE,
  invite_id TEXT NOT NULL UNIQUE,
  invite_expires_at DOUBLE PRECISION NOT NULL,
  arm TEXT NOT NULL CHECK (arm IN ('solo','together')),
  channel TEXT NOT NULL CHECK (channel IN ('direct','kakao','instagram')),
  entry TEXT NOT NULL CHECK (entry IN ('home','invite')),
  featured TEXT NOT NULL DEFAULT 'root' CHECK (featured IN ('root','ghost','frog')),
  created_at DOUBLE PRECISION NOT NULL,
  first_seen_at DOUBLE PRECISION,
  returned_at DOUBLE PRECISION
);
CREATE INDEX evolution_cohorts ON evolution_players(entry,first_seen_at);
CREATE TABLE evolution_arrivals (
  guest_id TEXT PRIMARY KEY REFERENCES sessions(id) ON DELETE CASCADE,
  sender_id TEXT REFERENCES evolution_players(owner_id) ON DELETE SET NULL,
  opened_at DOUBLE PRECISION NOT NULL,
  CHECK (guest_id <> sender_id)
);
CREATE INDEX evolution_arrival_sender ON evolution_arrivals(sender_id,opened_at);
CREATE TABLE evolution_choices (
  sender_id TEXT NOT NULL REFERENCES evolution_players(owner_id) ON DELETE CASCADE,
  guest_id TEXT NOT NULL REFERENCES evolution_players(owner_id) ON DELETE CASCADE,
  choice TEXT NOT NULL CHECK (choice IN ('ghost','frog')),
  created_at DOUBLE PRECISION NOT NULL,
  PRIMARY KEY (sender_id,guest_id),
  CHECK (sender_id <> guest_id)
);
CREATE INDEX evolution_guest_choices ON evolution_choices(guest_id,created_at);
CREATE TABLE evolution_discoveries (
  owner_id TEXT NOT NULL REFERENCES evolution_players(owner_id) ON DELETE CASCADE,
  choice TEXT NOT NULL CHECK (choice IN ('ghost','frog')),
  own INTEGER NOT NULL CHECK (own >= 0),
  together INTEGER NOT NULL CHECK (together >= 0),
  PRIMARY KEY (owner_id,choice),
  CHECK (own + together > 0)
);
