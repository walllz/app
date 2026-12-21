# راه‌اندازی ورود با شماره‌ی همراه

1. کاوه‌نگار: حساب بسازید و یک الگوی «اعتبارسنجی» تعریف و تأیید کنید. متن:

       کد ورود والز: %token

       @wallzz.ir #%token

   خط آخر برای خواندن خودکار کد است. دامنه باید همان دامنه‌ای باشد که برنامه روی آن باز می‌شود.
2. دیتابیس: محتوای `supabase/migrations/030_phone_login.sql` را در SQL Editor اجرا کنید.
3. تابع:

       supabase functions deploy send-sms --no-verify-jwt

4. Supabase > Authentication > Hooks > Send SMS: نوع HTTPS و آدرس تابع send-sms را بگذارید و Secret را بسازید.
5. Secretها:

       supabase secrets set SEND_SMS_HOOK_SECRET='v1,whsec_...' KAVENEGAR_API_KEY='...' KAVENEGAR_TEMPLATE='...'

6. Authentication > Providers > Phone را روشن کنید. طول کد ۶ رقم باشد.
7. برای جلوگیری از سوءاستفاده‌ی پیامکی، Rate Limits را کم نگه دارید.
8. اول Supabase را راه‌اندازی و امتحان کنید، بعد فایل‌های برنامه را منتشر کنید.
