-- 033: one admin-only summary of everything the database records, for the Analytics page. Safe to re-run. Run after 032.
create or replace function admin_insights(p_days int default 30) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare d int := greatest(1, least(coalesce(p_days, 30), 400)); since date; res jsonb;
begin
  if not is_admin() then raise exception 'admin only' using errcode = '42501'; end if;
  since := current_date - (d - 1);
  with
  st as (select wallpaper_id, sum(views) v, sum(downloads) dl from wallpaper_stats_daily where day >= since group by 1),
  fv as (select wallpaper_id, count(*) f from favorites where created_at >= since group by 1),
  per as (
    select w.id, w.slug, w.title, coalesce(c.name, '—') as category,
           coalesce(st.v, 0) v, coalesce(st.dl, 0) dl, coalesce(fv.f, 0) f
    from wallpapers w
    left join categories c on c.id = w.category_id
    left join st on st.wallpaper_id = w.id
    left join fv on fv.wallpaper_id = w.id
    where w.status = 'published'
  )
  select jsonb_build_object(
    'totals', jsonb_build_object(
      'views',      (select coalesce(sum(v), 0) from per),
      'downloads',  (select coalesce(sum(dl), 0) from per),
      'favorites',  (select coalesce(sum(f), 0) from per),
      'published',  (select count(*) from per),
      'untouched',  (select count(*) from per where v + dl + f = 0),
      'users',      (select count(*) from profiles),
      'newUsers',   (select count(*) from profiles where created_at >= since),
      'phoneUsers', (select count(*) from profiles where coalesce(phone, '') <> ''),
      'loggedIn',   (select count(distinct user_id) from login_events where created_at >= since),
      'push',       (select count(*) from push_subscriptions),
      'userCols',   (select count(*) from user_collections),
      'savedCols',  (select count(*) from saved_collections),
      'newsletter', (select count(*) from newsletter_subscribers)
    ),
    'daily', (select coalesce(jsonb_agg(jsonb_build_object(
        'day', g::date,
        'views',     (select coalesce(sum(views), 0) from wallpaper_stats_daily s where s.day = g::date),
        'downloads', (select coalesce(sum(downloads), 0) from wallpaper_stats_daily s where s.day = g::date),
        'favorites', (select count(*) from favorites f where f.created_at >= g and f.created_at < g + interval '1 day'),
        'users',     (select count(*) from profiles p where p.created_at >= g and p.created_at < g + interval '1 day')
      ) order by g), '[]'::jsonb) from generate_series(since, current_date, interval '1 day') g),
    'top', (select coalesce(jsonb_agg(to_jsonb(t)), '[]'::jsonb) from (
        select slug, title, category, v as views, dl as downloads, f as favorites
        from per where v + dl + f > 0 order by 5 * f + 3 * dl + v desc, slug limit 30) t),
    'categories', (select coalesce(jsonb_agg(to_jsonb(t)), '[]'::jsonb) from (
        select category, count(*) as walls, sum(v) as views, sum(dl) as downloads, sum(f) as favorites
        from per group by category order by sum(5 * f + 3 * dl + v) desc, category) t),
    'plans', (select coalesce(jsonb_agg(to_jsonb(t)), '[]'::jsonb) from (
        select plan, count(*) as n from subscriptions where ends_at is null or ends_at > now() group by plan order by 2 desc) t),
    'suggestions', (select coalesce(jsonb_agg(to_jsonb(t)), '[]'::jsonb) from (
        select lower(btrim(text)) as text, count(*) as n from category_suggestions group by 1 order by 2 desc, 1 limit 30) t),
    'reports', (select coalesce(jsonb_agg(to_jsonb(t)), '[]'::jsonb) from (
        select kind, ref, reason, created_at from reports order by created_at desc limit 30) t)
  ) into res;
  return res;
end $$;
revoke execute on function admin_insights(int) from public, anon;
grant execute on function admin_insights(int) to authenticated;
