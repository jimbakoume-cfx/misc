-- Live map, one position a second. A full check-in every second would be far too heavy (it rewrites the phone's
-- whole record and runs every alert rule), so while the map is watched the phone posts only its position to
-- kiosk_position, which keeps one small row per phone, and the dashboard reads those rows once a second with
-- kiosk_positions. Both are plain REST calls: no Edge Function invocation is spent on them.
CREATE TABLE IF NOT EXISTS device_positions (
  device_id INTEGER PRIMARY KEY REFERENCES devices(id) ON DELETE CASCADE,
  loc TEXT NOT NULL,
  seen DOUBLE PRECISION NOT NULL
) WITH (fillfactor = 50);
ALTER TABLE device_positions ENABLE ROW LEVEL SECURITY;

-- "every" is now the pace of positions: one a second unless live_every_sec says otherwise.
CREATE OR REPLACE FUNCTION kiosk_live() RETURNS JSONB LANGUAGE sql STABLE AS $$
  SELECT CASE WHEN kiosk_setting('report_location', '0') = '1'
               AND COALESCE(NULLIF(kiosk_setting('live_until', '0'), '')::double precision, 0) > kiosk_now()
         THEN jsonb_build_object(
                'sec', ceil((NULLIF(kiosk_setting('live_until', '0'), '')::double precision - kiosk_now()) / 1000)::int,
                'every', LEAST(GREATEST(COALESCE(NULLIF(kiosk_setting('live_every_sec', '1'), '')::int, 1), 1), 60))
         ELSE NULL END $$;
ALTER FUNCTION kiosk_live() SET search_path = public;

-- Phone -> server. The position is kept only while the map is being watched and reporting is on; the answer tells the
-- phone whether to go on. The phone's main record is refreshed at most every 15 seconds.
CREATE OR REPLACE FUNCTION kiosk_position(token TEXT, location JSONB) RETURNS JSONB
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE did INTEGER; t DOUBLE PRECISION := kiosk_now(); lv JSONB := kiosk_live();
BEGIN
  SELECT dv.id INTO did FROM devices dv WHERE dv.token_hash = kiosk_sha256(COALESCE(token, '')) AND dv.approved = 1;
  IF did IS NULL THEN RAISE EXCEPTION 'Unknown device' USING ERRCODE = 'PT401'; END IF;
  IF lv IS NOT NULL AND jsonb_typeof(location) = 'object' AND jsonb_exists(location, 'lat') AND jsonb_exists(location, 'lon') THEN
    INSERT INTO device_positions(device_id, loc, seen) VALUES (did, location::text, t)
      ON CONFLICT (device_id) DO UPDATE SET loc = EXCLUDED.loc, seen = EXCLUDED.seen;
    UPDATE devices dv SET last_location = location::text, last_seen = t WHERE dv.id = did AND COALESCE(dv.last_seen, 0) < t - 15000;
  END IF;
  RETURN jsonb_build_object('live', lv);
END $$;

-- Dashboard -> server, once a second. The key is handed to a signed-in dashboard by GET /api/live and changes every
-- time the map is opened afresh; without it, or once the map is closed, nothing is returned.
CREATE OR REPLACE FUNCTION kiosk_positions(key TEXT) RETURNS JSONB
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE t DOUBLE PRECISION := kiosk_now();
BEGIN
  IF COALESCE(key, '') = '' OR key <> kiosk_setting('live_key') OR kiosk_live() IS NULL THEN
    RAISE EXCEPTION 'Live map not open' USING ERRCODE = 'PT403';
  END IF;
  RETURN jsonb_build_object('now', t, 'positions', COALESCE((
    SELECT jsonb_agg(jsonb_build_object('id', p.device_id, 'seen', p.seen, 'loc', p.loc::jsonb))
      FROM device_positions p WHERE p.seen > t - 120000), '[]'::jsonb));
END $$;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
    EXECUTE 'REVOKE ALL ON TABLE public.device_positions FROM anon, authenticated';
    EXECUTE 'REVOKE EXECUTE ON FUNCTION public.kiosk_position(text, jsonb) FROM PUBLIC';
    EXECUTE 'REVOKE EXECUTE ON FUNCTION public.kiosk_positions(text) FROM PUBLIC';
    EXECUTE 'REVOKE EXECUTE ON FUNCTION public.kiosk_live() FROM PUBLIC, anon, authenticated';
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.kiosk_position(text, jsonb) TO anon';
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.kiosk_positions(text) TO anon';
  END IF;
END $$;
