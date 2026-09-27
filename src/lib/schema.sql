CREATE TABLE IF NOT EXISTS users (
 id uuid PRIMARY KEY, identity text NOT NULL, sign_type text NOT NULL, alias text NOT NULL,
 background text, goal text, minutes integer NOT NULL DEFAULT 20 CHECK(minutes BETWEEN 5 AND 120),
 leaderboard boolean NOT NULL DEFAULT false, onboarded boolean NOT NULL DEFAULT false,
 created_at timestamptz NOT NULL DEFAULT now(), UNIQUE(identity,sign_type)
);
CREATE TABLE IF NOT EXISTS challenges (id uuid PRIMARY KEY, payload jsonb NOT NULL, used boolean NOT NULL DEFAULT false, expires_at timestamptz NOT NULL);
CREATE TABLE IF NOT EXISTS sessions (token_hash text PRIMARY KEY,user_id uuid NOT NULL REFERENCES users(id),expires_at timestamptz NOT NULL);
CREATE TABLE IF NOT EXISTS workspaces (id text NOT NULL,user_id uuid NOT NULL REFERENCES users(id),files jsonb NOT NULL,revision integer NOT NULL DEFAULT 1,updated_at timestamptz NOT NULL DEFAULT now(),PRIMARY KEY(user_id,id));
CREATE TABLE IF NOT EXISTS assistance (user_id uuid REFERENCES users(id),exercise_id text NOT NULL,level integer NOT NULL DEFAULT 0, revealed boolean NOT NULL DEFAULT false,PRIMARY KEY(user_id,exercise_id));
CREATE TABLE IF NOT EXISTS attempts (id uuid PRIMARY KEY,user_id uuid NOT NULL REFERENCES users(id),exercise_id text NOT NULL,version integer NOT NULL,passed boolean NOT NULL,assisted boolean NOT NULL,concepts jsonb NOT NULL,feedback jsonb NOT NULL,created_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE IF NOT EXISTS xp_events (id uuid PRIMARY KEY,user_id uuid NOT NULL REFERENCES users(id),award_key text NOT NULL,points integer NOT NULL CHECK(points>0),attempt_id uuid NOT NULL REFERENCES attempts(id),created_at timestamptz NOT NULL DEFAULT now(),UNIQUE(user_id,award_key));
CREATE TABLE IF NOT EXISTS jobs (id uuid PRIMARY KEY,user_id uuid NOT NULL REFERENCES users(id),exercise_id text NOT NULL,request_key uuid NOT NULL,files jsonb NOT NULL,status text NOT NULL DEFAULT 'queued' CHECK(status IN ('queued','running','passed','failed','error')),kind text NOT NULL DEFAULT 'submit',result jsonb,claimed_at timestamptz,created_at timestamptz NOT NULL DEFAULT now(),UNIQUE(user_id,request_key));
CREATE INDEX IF NOT EXISTS jobs_queue ON jobs(created_at) WHERE status='queued';
CREATE INDEX IF NOT EXISTS attempts_user ON attempts(user_id,created_at);
CREATE TABLE IF NOT EXISTS tutor_messages (id uuid PRIMARY KEY,user_id uuid NOT NULL REFERENCES users(id),exercise_id text NOT NULL,role text NOT NULL,content text NOT NULL,created_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE IF NOT EXISTS squads (id uuid PRIMARY KEY,owner_id uuid NOT NULL REFERENCES users(id),name text NOT NULL,invite_hash text NOT NULL UNIQUE,weekly_goal integer NOT NULL DEFAULT 5 CHECK(weekly_goal BETWEEN 1 AND 100),created_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE IF NOT EXISTS memberships (squad_id uuid REFERENCES squads(id) ON DELETE CASCADE,user_id uuid REFERENCES users(id),share_progress boolean NOT NULL DEFAULT false,joined_at timestamptz NOT NULL DEFAULT now(),PRIMARY KEY(squad_id,user_id));
CREATE TABLE IF NOT EXISTS reflections (id uuid PRIMARY KEY,squad_id uuid REFERENCES squads(id) ON DELETE CASCADE,user_id uuid REFERENCES users(id),body text NOT NULL,created_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE IF NOT EXISTS reports (id uuid PRIMARY KEY,reporter_id uuid REFERENCES users(id),squad_id uuid REFERENCES squads(id) ON DELETE CASCADE,body text NOT NULL,created_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE IF NOT EXISTS service_events (id uuid PRIMARY KEY,user_id uuid REFERENCES users(id),kind text NOT NULL,metadata jsonb NOT NULL DEFAULT '{}',created_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE IF NOT EXISTS worker_health (id text PRIMARY KEY,heartbeat timestamptz NOT NULL,runtime text NOT NULL);
CREATE TABLE IF NOT EXISTS counter_projects (user_id uuid PRIMARY KEY REFERENCES users(id),tx_hash text NOT NULL,value text NOT NULL,block_number text,updated_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE IF NOT EXISTS chain_receipts (id uuid PRIMARY KEY,user_id uuid REFERENCES users(id),network text NOT NULL,tx_hash text NOT NULL,block_number text,value text,created_at timestamptz NOT NULL DEFAULT now(),UNIQUE(network,tx_hash));
CREATE TABLE IF NOT EXISTS project_portfolios (
 id uuid PRIMARY KEY,
 user_id uuid NOT NULL UNIQUE REFERENCES users(id),
 title text NOT NULL CHECK(char_length(title) BETWEEN 4 AND 100),
 explanation text NOT NULL CHECK(char_length(explanation) BETWEEN 80 AND 2000),
 files jsonb NOT NULL,
 exercise_version integer NOT NULL,
 receipt_hash text NOT NULL,
 receipt_block text,
 alias text,
 published_at timestamptz NOT NULL DEFAULT now(),
 updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS builder_challenge_entries (
 id uuid PRIMARY KEY,
 user_id uuid NOT NULL REFERENCES users(id),
 challenge_id text NOT NULL,
 week_start date NOT NULL,
 artifact_url text,
 reflection text NOT NULL CHECK(char_length(reflection) BETWEEN 80 AND 2000),
 created_at timestamptz NOT NULL DEFAULT now(),
 updated_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE(user_id,week_start)
);
CREATE TABLE IF NOT EXISTS knowledge_cards (
 id uuid PRIMARY KEY,
 user_id uuid NOT NULL REFERENCES users(id),
 exercise_id text NOT NULL,
 exercise_version integer NOT NULL,
 body text NOT NULL CHECK(char_length(body) BETWEEN 80 AND 2000),
 show_alias boolean NOT NULL DEFAULT false,
 status text NOT NULL CHECK(status IN ('draft','pending','published','rejected')),
 reviewer_note text,
 created_at timestamptz NOT NULL DEFAULT now(),
 updated_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE(user_id,exercise_id)
);
CREATE INDEX IF NOT EXISTS knowledge_cards_public ON knowledge_cards(updated_at DESC) WHERE status='published';
CREATE TABLE IF NOT EXISTS squad_discussion_posts (
 id uuid PRIMARY KEY,
 squad_id uuid NOT NULL REFERENCES squads(id) ON DELETE CASCADE,
 user_id uuid NOT NULL REFERENCES users(id),
 exercise_id text NOT NULL,
 phase text NOT NULL CHECK(phase IN ('claim','challenge','synthesis')),
 parent_id uuid REFERENCES squad_discussion_posts(id),
 body text NOT NULL CHECK(char_length(body) BETWEEN 30 AND 1200),
 created_at timestamptz NOT NULL DEFAULT now(),
 CHECK((phase='claim' AND parent_id IS NULL) OR (phase<>'claim' AND parent_id IS NOT NULL))
);
CREATE UNIQUE INDEX IF NOT EXISTS squad_one_synthesis_per_challenge ON squad_discussion_posts(parent_id) WHERE phase='synthesis';
CREATE INDEX IF NOT EXISTS squad_discussion_recent ON squad_discussion_posts(squad_id,created_at DESC);
CREATE TABLE IF NOT EXISTS knowledge_promotions (
 card_id uuid PRIMARY KEY REFERENCES knowledge_cards(id) ON DELETE CASCADE,
 exercise_id text NOT NULL UNIQUE,
 exercise_version integer NOT NULL,
 review_note text NOT NULL,
 promoted_at timestamptz NOT NULL DEFAULT now()
);
