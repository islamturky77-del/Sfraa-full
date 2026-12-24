// Islam's approved prize-season decisions (2026-12-24). Inactive until the
// app is published in the stores AND an admin activates the season.
export const PRIZE_SEASON = {
  active: false,
  activation: 'after_app_store_publication_and_admin_activation',
  seasonLength: 'monthly',
  baselineBudgetEgp: 30000,
  maxBudgetEgp: 45000, // expansion pool if more people reach a goal
  baselineWinners: 20,
  winRule: 'everyone_reaching_goal_wins_until_max_budget_cap',
  eligibleCountries: ['EG', 'SA'],
  minAge: 16,
  guardianConsentUnder18: true,
  identityVerification: 'full_from_start_via_secure_provider_or_manual_admin_review',
  pointsExpire: 'end_of_season_month',
  // Calibration: 38 tasks total 11,875 points once + weekly challenge
  // 600 x up to 4 weeks (one already counted) = 13,675 max in a month.
  maxMonthlyTaskPoints: 13675,
  prizes: [
    { prize_key: 'shopping_voucher', category: 'shopping', title: 'منتج تسوق أو قسيمة شراء بقيمة 785 جنيهًا',
      description: 'منتج أو قسيمة شراء، والتسليم حسب نوع الجائزة ودولة الفائز (مصر أو السعودية).',
      required_points: 6000, value_egp: 785, stock: 14, baseline_stock: 14, per_user_limit: 1,
      eligible_countries: ['EG', 'SA'], delivery_method: 'voucher_or_product_by_country',
      terms: 'موسم شهري بعد نشر التطبيق وتفعيل الإدارة. تحقق هوية كامل من البداية، 16 سنة فأكثر وموافقة ولي الأمر تحت 18، والنقاط تنتهي آخر الشهر.',
      is_active: false },
    { prize_key: 'cash_amount', category: 'cash', title: 'مبلغ نقدي 2,000 جنيه',
      description: 'مبلغ نقدي يسلَّم بالطريقة المناسبة لدولة الفائز بعد مراجعة الهوية والنشاط.',
      required_points: 10000, value_egp: 2000, stock: 5, baseline_stock: 5, per_user_limit: 1,
      eligible_countries: ['EG', 'SA'], delivery_method: 'cash_by_country',
      terms: 'موسم شهري بعد نشر التطبيق وتفعيل الإدارة. تحقق هوية كامل من البداية، 16 سنة فأكثر وموافقة ولي الأمر تحت 18، والنقاط تنتهي آخر الشهر.',
      is_active: false },
    { prize_key: 'paid_trip', category: 'trip', title: 'رحلة مدفوعة بقيمة 9,000 جنيه',
      description: 'رحلة أو إقامة بقيمة 9,000 جنيه، والتفاصيل والتواريخ تؤكد مع الفائز بعد المراجعة.',
      required_points: 12500, value_egp: 9000, stock: 1, baseline_stock: 1, per_user_limit: 1,
      eligible_countries: ['EG', 'SA'], delivery_method: 'trip_booking',
      terms: 'موسم شهري بعد نشر التطبيق وتفعيل الإدارة. تحقق هوية كامل من البداية، 16 سنة فأكثر وموافقة ولي الأمر تحت 18، والنقاط تنتهي آخر الشهر، ووثائق السفر مسؤولية الفائز.',
      is_active: false },
  ],
} as const;

export const PRIZE_SEASON_TERMS =
  'موسم جوائز شهري يبدأ بعد نشر التطبيق على المتاجر وتفعيل الإدارة. الميزانية الأساسية 30,000 جنيه لعدد 20 فائزًا: رحلة 9,000 + خمس جوائز نقدية × 2,000 + أربع عشرة جائزة تسوق بمتوسط 785 جنيهًا. كل من يوصل لهدف النقاط يفوز، وتزيد الميزانية عند الحاجة بحد أقصى 45,000 جنيه شهريًا. الأهلية لمصر والسعودية، 16 سنة فأكثر وبموافقة ولي الأمر تحت 18، مع تحقق هوية كامل من البداية عبر مزود آمن أو مراجعة إدارية، من غير إرسال صورة بطاقة في المحادثات. نقاط الموسم تنتهي آخر الشهر. التسليم حسب نوع الجائزة ودولة الفائز، وبعد مراجعة ضد الغش.';
