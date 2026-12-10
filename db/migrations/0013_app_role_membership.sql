-- 0013 — managed Postgres (Neon, Supabase, RDS): the migration user is not a superuser, so it must be a
-- member of ripose_app to run `set local role ripose_app` (Row Level Security for user queries).
do $$
begin
  execute format('grant ripose_app to %I', current_user);
exception when others then
  raise notice 'grant ripose_app skipped: %', sqlerrm; -- already a member, or a superuser
end $$;
