# راه‌اندازی خرید بازار

۱. Supabase ← SQL Editor: محتوای `supabase/migrations/038_bazaar_purchases.sql` را Paste و Run کنید.
۲. Supabase ← Edge Functions ← Deploy a new function: نام `bazaar-verify`، محتوای `supabase/functions/bazaar-verify/index.ts`.
   در تنظیمات همان تابع، «Verify JWT» را خاموش کنید (تابع خودش کاربر را بررسی می‌کند).
۳. بازار ← API پیشخان: کلید را بگیرید. Supabase ← Edge Functions ← Secrets: نام `BAZAAR_API_SECRET`.
۴. فایل‌های سایت را منتشر کنید (نسخه 1.9.285). APK جدید لازم نیست.
۵. تست روی گوشی: اپ نصب‌شده از بازار ← ورود به حساب ← والز+ ← طرح ماهانه.
