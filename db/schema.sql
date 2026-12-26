CREATE TYPE public.app_role AS ENUM ('fan','admin');
CREATE TABLE public.profiles(id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,name text NOT NULL);
CREATE TABLE public.user_roles(user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,role public.app_role NOT NULL DEFAULT 'fan',PRIMARY KEY(user_id,role));
CREATE TABLE public.matches(id text PRIMARY KEY,title text NOT NULL,seq integer NOT NULL DEFAULT 0,innings integer NOT NULL DEFAULT 1,legal_balls integer NOT NULL DEFAULT 0,runs integer NOT NULL DEFAULT 0,wickets integer NOT NULL DEFAULT 0,last_ball_at timestamptz);
CREATE TABLE public.balls(match_id text REFERENCES public.matches(id),seq integer NOT NULL,innings integer NOT NULL,over_no integer NOT NULL,ball integer NOT NULL,runs integer NOT NULL,wicket boolean NOT NULL DEFAULT false,legal boolean NOT NULL DEFAULT true,batter text NOT NULL,bowler text NOT NULL,commentary text NOT NULL,ai_commentary text,created_at timestamptz NOT NULL DEFAULT now(),PRIMARY KEY(match_id,seq));
CREATE TABLE public.predictions(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),match_id text NOT NULL REFERENCES public.matches(id),user_id uuid NOT NULL REFERENCES public.profiles(id),innings integer NOT NULL,over_no integer NOT NULL,bucket text NOT NULL CHECK(bucket IN ('0-5','6-10','11+')),points integer,created_at timestamptz NOT NULL DEFAULT now(),UNIQUE(match_id,user_id,innings,over_no));
CREATE INDEX predictions_user_idx ON public.predictions(user_id,created_at DESC);
CREATE INDEX predictions_match_idx ON public.predictions(match_id,innings,over_no);
CREATE TABLE public.chat(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),match_id text NOT NULL REFERENCES public.matches(id),user_id uuid NOT NULL REFERENCES public.profiles(id),text text NOT NULL CHECK(length(text) BETWEEN 1 AND 300),created_at timestamptz NOT NULL DEFAULT now());
CREATE INDEX chat_match_idx ON public.chat(match_id,created_at DESC,id);
CREATE INDEX chat_user_idx ON public.chat(user_id,created_at DESC);
GRANT SELECT ON public.matches,public.balls,public.profiles,public.chat TO anon,authenticated;
GRANT SELECT ON public.predictions,public.user_roles TO authenticated;
GRANT ALL ON public.matches,public.balls,public.profiles,public.chat,public.predictions,public.user_roles TO service_role;
ALTER TABLE public.matches ENABLE ROW LEVEL SECURITY; ALTER TABLE public.balls ENABLE ROW LEVEL SECURITY; ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY; ALTER TABLE public.chat ENABLE ROW LEVEL SECURITY; ALTER TABLE public.predictions ENABLE ROW LEVEL SECURITY; ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
CREATE POLICY matches_read ON public.matches FOR SELECT TO anon,authenticated USING(true);
CREATE POLICY balls_read ON public.balls FOR SELECT TO anon,authenticated USING(true);
CREATE POLICY profiles_read ON public.profiles FOR SELECT TO authenticated USING(id=(SELECT auth.uid()));
CREATE POLICY chat_read ON public.chat FOR SELECT TO authenticated USING(user_id=(SELECT auth.uid()));
CREATE FUNCTION public.match_chat(_match text) RETURNS TABLE(id uuid,match_id text,text text,created_at timestamptz,name text) LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$ SELECT c.id,c.match_id,c.text,c.created_at,p.name FROM public.chat c JOIN public.profiles p ON p.id=c.user_id WHERE c.match_id=_match ORDER BY c.created_at DESC,c.id DESC LIMIT 40 $$;
REVOKE ALL ON FUNCTION public.match_chat(text) FROM public; GRANT EXECUTE ON FUNCTION public.match_chat(text) TO anon,authenticated,service_role;
CREATE POLICY predictions_read ON public.predictions FOR SELECT TO authenticated USING(user_id=(SELECT auth.uid()));
CREATE POLICY roles_read ON public.user_roles FOR SELECT TO authenticated USING(user_id=(SELECT auth.uid()));
CREATE FUNCTION public.new_fan() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ BEGIN INSERT INTO public.profiles(id,name) VALUES(new.id,left(coalesce(new.raw_user_meta_data->>'name','Cricket fan'),50)); INSERT INTO public.user_roles(user_id,role) VALUES(new.id,'fan'); RETURN new; END; $$;
CREATE TRIGGER new_fan AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION public.new_fan();
CREATE FUNCTION public.has_role(_user_id uuid,_role public.app_role) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$ SELECT EXISTS(SELECT 1 FROM public.user_roles WHERE user_id=_user_id AND role=_role) $$;
REVOKE ALL ON FUNCTION public.has_role(uuid,public.app_role) FROM public,anon; GRANT EXECUTE ON FUNCTION public.has_role(uuid,public.app_role) TO authenticated,service_role;
INSERT INTO public.matches(id,title) VALUES('demo','India vs Australia · T20 International');
CREATE FUNCTION public.simulate_ball(_match text DEFAULT 'demo') RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE m public.matches; b public.balls; n integer; r integer; w boolean; l boolean; ob integer; bat text; total integer; actual text;
BEGIN
SELECT * INTO m FROM public.matches WHERE id=_match FOR UPDATE;
IF NOT FOUND THEN RAISE EXCEPTION 'Match not found'; END IF;
IF m.last_ball_at IS NOT NULL AND m.last_ball_at>now()-interval '2.8 seconds' THEN RETURN '{}'::jsonb; END IF;
IF m.legal_balls>=120 OR m.wickets>=10 THEN m.innings:=m.innings+1; m.legal_balls:=0; m.runs:=0; m.wickets:=0; END IF;
n:=m.seq+1; l:=n%17<>0; w:=l AND n%23=0;
r:=CASE WHEN NOT l THEN 1 WHEN w THEN 0 ELSE (ARRAY[1,0,4,1,2,0,6,1,0,2,4,1])[1+(n%12)] END;
ob:=m.legal_balls/6;
bat:=(ARRAY['Virat Kohli','Shubman Gill','Suryakumar Yadav','Hardik Pandya','Rishabh Pant','Ravindra Jadeja','Axar Patel','Washington Sundar','Jasprit Bumrah','Mohammed Siraj','Arshdeep Singh'])[least(m.wickets+1,11)];
INSERT INTO public.balls(match_id,seq,innings,over_no,ball,runs,wicket,legal,batter,bowler,commentary) VALUES(_match,n,m.innings,ob,m.legal_balls%6+1,r,w,l,bat,CASE WHEN ob%2=0 THEN 'Pat Cummins' ELSE 'Mitchell Starc' END,CASE WHEN w THEN 'WICKET! '||bat||' is dismissed.' WHEN NOT l THEN 'Wide delivery. One extra added.' WHEN r=6 THEN 'SIX! '||bat||' clears the boundary.' WHEN r=4 THEN 'FOUR! '||bat||' finds the boundary.' WHEN r=0 THEN 'A dot ball. No runs added.' ELSE bat||' adds '||r||' run(s).' END) RETURNING * INTO b;
UPDATE public.matches SET seq=n,innings=m.innings,legal_balls=m.legal_balls+CASE WHEN l THEN 1 ELSE 0 END,runs=m.runs+r,wickets=m.wickets+CASE WHEN w THEN 1 ELSE 0 END,last_ball_at=now() WHERE id=_match;
IF l AND (m.legal_balls+1)%6=0 THEN
SELECT sum(runs) INTO total FROM public.balls WHERE match_id=_match AND innings=m.innings AND over_no=ob;
actual:=CASE WHEN total<=5 THEN '0-5' WHEN total<=10 THEN '6-10' ELSE '11+' END;
UPDATE public.predictions SET points=CASE WHEN bucket=actual THEN 10 WHEN (bucket='0-5' AND actual='11+') OR (bucket='11+' AND actual='0-5') THEN 0 ELSE 3 END WHERE match_id=_match AND innings=m.innings AND over_no=ob;
END IF;
RETURN to_jsonb(b);
END; $$;
REVOKE ALL ON FUNCTION public.simulate_ball(text) FROM public,anon,authenticated; GRANT EXECUTE ON FUNCTION public.simulate_ball(text) TO service_role;
CREATE FUNCTION public.place_prediction(_match text,_innings integer,_over integer,_bucket text) RETURNS public.predictions LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE m public.matches;p public.predictions;
BEGIN
IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Sign in required'; END IF;
SELECT * INTO m FROM public.matches WHERE id=_match FOR UPDATE;
IF NOT FOUND THEN RAISE EXCEPTION 'Match not found'; END IF;
IF _innings<>m.innings OR _over<>(CASE WHEN m.legal_balls%6=0 THEN m.legal_balls/6 ELSE m.legal_balls/6+1 END) OR EXISTS(SELECT 1 FROM public.balls WHERE match_id=_match AND innings=_innings AND over_no=_over) THEN RAISE EXCEPTION 'Prediction is locked'; END IF;
INSERT INTO public.predictions(match_id,user_id,innings,over_no,bucket) VALUES(_match,auth.uid(),_innings,_over,_bucket) RETURNING * INTO p;
RETURN p;
END; $$;
REVOKE ALL ON FUNCTION public.place_prediction(text,integer,integer,text) FROM public,anon; GRANT EXECUTE ON FUNCTION public.place_prediction(text,integer,integer,text) TO authenticated;
CREATE FUNCTION public.send_chat(_match text,_user uuid,_text text) RETURNS public.chat LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE c public.chat;
BEGIN
PERFORM pg_advisory_xact_lock(hashtext(_user::text));
IF (SELECT count(*) FROM public.chat WHERE user_id=_user AND created_at>now()-interval '10 seconds')>=5 THEN RAISE EXCEPTION 'Chat limit: five messages per ten seconds'; END IF;
INSERT INTO public.chat(match_id,user_id,text) VALUES(_match,_user,_text) RETURNING * INTO c;
RETURN c;
END; $$;
REVOKE ALL ON FUNCTION public.send_chat(text,uuid,text) FROM public,anon,authenticated; GRANT EXECUTE ON FUNCTION public.send_chat(text,uuid,text) TO service_role;
CREATE FUNCTION public.match_leaderboard(_match text) RETURNS TABLE(name text,points bigint,picks bigint) LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$ SELECT p.name,sum(coalesce(x.points,0)),count(*) FROM public.predictions x JOIN public.profiles p ON p.id=x.user_id WHERE match_id=_match GROUP BY p.id,p.name ORDER BY sum(coalesce(x.points,0)) DESC,p.name LIMIT 20 $$;
REVOKE ALL ON FUNCTION public.match_leaderboard(text) FROM public; GRANT EXECUTE ON FUNCTION public.match_leaderboard(text) TO anon,authenticated,service_role;
ALTER PUBLICATION supabase_realtime ADD TABLE public.balls,public.matches,public.chat;
