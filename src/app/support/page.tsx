import { Shell, Card } from '@/components/ui';
import { SUPPORT_EMAIL, APP_NAME } from '@/lib/legal';
export const metadata = { title: 'الدعم — سفرة' };
export default function SupportPage() {
  return (<Shell><Card>
    <h1>الدعم والتواصل — {APP_NAME}</h1>
    <p>لأي سؤال أو مشكلة أو بلاغ عن محتوى مسيء، راسلنا على: <b dir="ltr">{SUPPORT_EMAIL}</b></p>
    <ul>
      <li><a href="/privacy">سياسة الخصوصية</a></li>
      <li><a href="/terms">شروط الاستخدام وقواعد المجتمع</a></li>
      <li><a href="/delete-account">حذف الحساب وبياناته</a></li>
    </ul>
    <p>داخل التطبيق تقدر تبلّغ عن أي تجربة أو تعليق أو مستخدم، وتحظر أي مستخدم، من أزرار الإبلاغ والحظر في صفحات المحتوى والملفات الشخصية.</p>
  </Card></Shell>);
}
