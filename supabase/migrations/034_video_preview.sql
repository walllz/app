-- v2.78.0: small preview file for video wallpapers. Run once after 033.
alter table public.wallpaper_media drop constraint if exists wallpaper_media_role_check;
alter table public.wallpaper_media add constraint wallpaper_media_role_check
  check (role in ('main','thumb','video','poster','day','night','lock','home','preview'));
