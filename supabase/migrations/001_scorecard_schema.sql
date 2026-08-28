-- Agent Governance Scorecard schema. Public lead-gen tool -- no visitor
-- auth, every write goes through the service-role key from a Next.js API
-- route (see lib/supabase.ts). RLS is still mandatory per this org's own
-- non-negotiables even though there's no anon-key client for it to
-- protect against yet -- locking it to service_role now costs nothing and
-- means a future anon-key client (an analytics dashboard, say) doesn't
-- accidentally get broader access than intended by default.

CREATE TABLE IF NOT EXISTS scorecard_sessions (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    score       INTEGER NOT NULL CHECK (score >= 0 AND score <= 100),
    risk_band   TEXT NOT NULL CHECK (risk_band IN ('low', 'medium', 'high', 'critical')),
    email       TEXT,
    utm_source  TEXT,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE scorecard_sessions ENABLE ROW LEVEL SECURITY;
CREATE POLICY service_role_all ON scorecard_sessions
    FOR ALL TO service_role USING (true) WITH CHECK (true);

CREATE INDEX IF NOT EXISTS idx_scorecard_sessions_created_at ON scorecard_sessions (created_at);


CREATE TABLE IF NOT EXISTS scorecard_findings (
    id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    session_id   UUID NOT NULL REFERENCES scorecard_sessions(id) ON DELETE CASCADE,
    question_id  TEXT NOT NULL,
    answer       TEXT NOT NULL CHECK (answer IN ('yes', 'partial', 'no')),
    points       INTEGER NOT NULL CHECK (points IN (0, 3, 7)),
    UNIQUE (session_id, question_id)
);

ALTER TABLE scorecard_findings ENABLE ROW LEVEL SECURITY;
CREATE POLICY service_role_all ON scorecard_findings
    FOR ALL TO service_role USING (true) WITH CHECK (true);

CREATE INDEX IF NOT EXISTS idx_scorecard_findings_session ON scorecard_findings (session_id);
