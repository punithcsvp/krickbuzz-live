ALTER POLICY profiles_read ON public.profiles TO authenticated USING (id = (select auth.uid()));
ALTER POLICY chat_read ON public.chat TO authenticated USING (user_id = (select auth.uid()));
CREATE FUNCTION public.match_chat(_match text) RETURNS TABLE(id uuid, match_id text, text text, created_at timestamptz, name text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT c.id, c.match_id, c.text, c.created_at, p.name
  FROM public.chat c JOIN public.profiles p ON p.id = c.user_id
  WHERE c.match_id = _match
  ORDER BY c.created_at DESC, c.id DESC
  LIMIT 40
$$;
REVOKE ALL ON FUNCTION public.match_chat(text) FROM public;
GRANT EXECUTE ON FUNCTION public.match_chat(text) TO anon, authenticated, service_role;
COMMENT ON FUNCTION public.match_chat(text) IS 'Public match chat projection: latest 40 messages and display names only; never returns account identifiers.';