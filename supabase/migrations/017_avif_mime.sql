-- 017: allow AVIF files in the "wallpapers" storage bucket.
-- The admin (v2.24.0) now writes ...-w360/-w720/-w1080.avif next to the WebP thumbnail sizes, and an AVIF can also be uploaded as an original.
-- Only adds 'image/avif' to the existing allow-list; a bucket without an allow-list (null) is left alone.
-- Safe to re-run. Run after 016.

update storage.buckets
   set allowed_mime_types = array_append(allowed_mime_types, 'image/avif')
 where id = 'wallpapers'
   and allowed_mime_types is not null
   and not ('image/avif' = any (allowed_mime_types));
