-- Live map: while somebody has the dashboard's live map open, the server keeps "live_until" (epoch ms) a little in
-- the future. Every check-in answer then carries {"sec": seconds left, "every": seconds between check-ins}, and the
-- phone (kiosk 1.4.16+) checks in at that pace with a fresh position. Nothing is sent when location reporting is off
-- for the fleet, and the phones return to their normal pace by themselves once the map is closed.
CREATE OR REPLACE FUNCTION kiosk_live() RETURNS JSONB LANGUAGE sql STABLE AS $$
  SELECT CASE WHEN kiosk_setting('report_location', '0') = '1'
               AND COALESCE(NULLIF(kiosk_setting('live_until', '0'), '')::double precision, 0) > kiosk_now()
         THEN jsonb_build_object(
                'sec', ceil((NULLIF(kiosk_setting('live_until', '0'), '')::double precision - kiosk_now()) / 1000)::int,
                'every', LEAST(GREATEST(COALESCE(NULLIF(kiosk_setting('live_every_sec', '10'), '')::int, 10), 5), 60))
         ELSE NULL END $$;
ALTER FUNCTION kiosk_live() SET search_path = public;

-- kiosk_heartbeat answers {policy, commands}; add "live" next to them. The function is patched in place so that this
-- file does not have to repeat its whole body.
DO $do$
DECLARE src TEXT; old TEXT := $s$result := jsonb_build_object('policy', kiosk_policy(d), 'commands', cmds);$s$;
        new TEXT := $s$result := jsonb_build_object('policy', kiosk_policy(d), 'commands', cmds, 'live', kiosk_live());$s$;
BEGIN
  SELECT pg_get_functiondef(p.oid) INTO src FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
   WHERE n.nspname = 'public' AND p.proname = 'kiosk_heartbeat';
  IF position('kiosk_live()' IN src) > 0 THEN RETURN; END IF;
  IF position(old IN src) = 0 THEN RAISE EXCEPTION 'kiosk_heartbeat: the line to extend was not found'; END IF;
  EXECUTE replace(src, old, new);
END $do$;
