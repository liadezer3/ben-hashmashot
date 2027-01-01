# Project architecture

- Homepage tool menu entries activate controlled dialogs through callbacks, rather than linking back to the homepage, so explicit tool access works independently of automatic Shabbat phase panels.
- Scheduled Shabbat email dispatch stays in the existing Supabase cron callback and uses atomic database claims plus a provider idempotency key, so overlapping callbacks cannot duplicate mail.
