# راه‌اندازی ورود با شماره‌ی همراه

1. IPPanel: یک پترن با متغیر `user_code` بسازید و منتظر تأییدش بمانید. متن:

       کد ورود والز: %user_code%

       @wallzz.ir #%user_code%

   خط آخر برای خواندن خودکار کد است. دامنه باید همان دامنه‌ای باشد که برنامه روی آن باز می‌شود.
2. دیتابیس: محتوای `supabase/migrations/030_phone_login.sql` را در SQL Editor اجرا کنید.
3. تابع:

       supabase functions deploy send-sms --no-verify-jwt

4. Supabase > Authentication > Hooks > Send SMS: نوع HTTPS و آدرس تابع send-sms را بگذارید و Secret را بسازید.
5. Secretها (شماره‌ی فرستنده و کد پترن خودتان را بگذارید):

       supabase secrets set SEND_SMS_HOOK_SECRET='v1,whsec_...' IPPANEL_API_KEY='...' IPPANEL_SENDER='+983000505' IPPANEL_PATTERN='9yzu1hn1znur85l'

6. Authentication > Providers > Phone را روشن کنید. طول کد ۶ رقم باشد.
7. برای جلوگیری از سوءاستفاده‌ی پیامکی، Rate Limits را کم نگه دارید.
8. اول Supabase را راه‌اندازی و امتحان کنید، بعد فایل‌های برنامه را منتشر کنید.

9. راه ساده‌تر برای مرحله‌ی ۵: migration شماره‌ی `031_private_settings.sql` را اجرا کنید و کلید، شماره‌ی فرستنده و کد پترن را در ادمین > Cloud > SMS login وارد کنید. تابع اول از دیتابیس می‌خواند و اگر چیزی نبود از Secretها.
