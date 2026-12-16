# مركز الإشعارات (المرحلة 8)

## ما هو موجود
- الجدول `notifications` معرّف أصلاً في `supabase/schema.sql` (مع فهارس وRLS).
- الصفحة: `src/app/notifications/page.tsx` — قائمة، عدد غير المقروء، تعليم الكل/الواحد
  كمقروء، روابط عميقة حسب النوع (تجربة/تحديات/بروفايل/…)، ووقت نسبي بالعربي.
- الـ API: `src/app/api/notifications/route.ts`
  - `GET ?action=getnotifications&limit=100` — الأحدث أولاً + `unread_count` الحقيقي.
  - `POST {action:'marknotificationsread', ids?}` — الكل أو ids محددة، ويرجع `marked_count`.

## مصادر الإشعارات
| النوع | متى يُنشأ |
|---|---|
| `comment` / `comment_reply` | عند تعليق/رد جديد (`api/experiences/[id]/comment`) لصاحب التجربة/التعليق، لا للنفس |
| `country_experience` | عند نشر تجربة: لمتابِعي دولتها (`country_follows`) عدا الكاتب؛ وعند فتح المركز يُستكمل أي فائت (آخر 14 يوم، بعد بدء المتابعة فقط) |
| `weekly_challenge` | عند فتح المركز: تحدي الأسبوع الحالي المفتوح، مرة واحدة لكل تحدي |
| أنواع سابقة | like, follow, gift, guide_booking, consultation, poll, duel, streak_badge… (موجودة من قبل) |

المزامنة المشتقة في `src/lib/notifications.ts` (`syncDerivedNotifications`) وتُستدعى من
GET قبل القائمة، مع منع تكرار بفحص (kind, ref_id) — فلا تتكرر مهما فُتح المركز.

## التعامل الرشيق لو الجدول غائب من القاعدة الحية
كل الإنشاء best-effort (`notifyUser` لا يرمي أبداً) فالتعليق/النشر لا ينكسران.
GET/POST يرجعان `table_missing: true` مع قائمة فارغة بدل 500، والصفحة تعرض رسالة
«غير مفعّل بعد».

## الهجرة
`supabase/migrations/20261217_notifications.sql` — idempotent. **ليست لازمة** إن كانت
القاعدة الحية مبنية من `schema.sql` الحالي (الجدول فيها). تُشغَّل فقط إن ظهر
`table_missing`، أو لإضافة فهرس منع تكرار الإشعارات المشتقة وفهرس غير المقروء.

## إشعارات محلية (Capacitor)
عند فتح المركز في التطبيق الأصلي تُجدوَل/تُحدَّث مذكّرة تحدي أسبوعي متكررة
(الاثنين 10:00 صباحاً بتوقيت الجهاز، id ثابت 880001 فلا تتكدس) عبر
`scheduleWeeklyChallengeReminder` في `src/lib/native.ts`
(`@capacitor/local-notifications`). على الويب لا تفعل شيئاً.
