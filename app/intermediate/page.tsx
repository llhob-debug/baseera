"use client";

import { useMemo, useState } from "react";
import NotesBox from "@/app/components/NotesBox";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
  ReferenceLine,
} from "recharts";

export default function IntermediateAnalysisPage() {
  /* ===== Inputs ===== */
  const [revenue, setRevenue] = useState<number>(0);
  const [costs, setCosts] = useState<number>(0);

  /* ===== Calculations ===== */
  const profit = revenue - costs;
  const margin = revenue > 0 ? Math.round((profit / revenue) * 100) : 0;

  /* ===== Cash Flow Chart ===== */
  const cashFlowChart = [
    { name: "الإيرادات", value: revenue },
    { name: "التكاليف", value: costs },
    { name: "الصافي", value: profit },
  ];

  /* ===== Revenue Distribution (تقريبي) ===== */
  const revenueDistribution = useMemo(() => {
    if (revenue <= 0) return [];
    return [
      { name: "مصدر رئيسي", value: Math.round(revenue * 0.6) },
      { name: "مصادر ثانوية", value: Math.round(revenue * 0.25) },
      { name: "مصادر أخرى", value: Math.round(revenue * 0.15) },
    ];
  }, [revenue]);

  /* ===== 🔒 Performance Fragility Indicator (Paid) ===== */
  const fragility = useMemo(() => {
    if (revenue <= 0) return "غير قابل للتقييم";
    if (profit <= 0) return "هش";
    if (margin < 15) return "حساس";
    return "متماسك";
  }, [revenue, profit, margin]);

  const fragilityText = {
    متماسك:
      "الأداء الحالي يحقق فائضًا مع هامش مقبول نسبيًا، ما يشير إلى قدرة أفضل على امتصاص التقلبات البسيطة.",
    حساس:
      "رغم وجود فائض، إلا أن هامش الربح محدود، ما يجعل الأداء حساسًا لأي تغير بسيط في التكاليف.",
    هش:
      "الأداء الحالي لا يتحمل الصدمات التشغيلية، وقد يؤدي أي تغير محدود إلى عجز.",
    "غير قابل للتقييم":
      "البيانات غير كافية لتقييم هشاشة الأداء.",
  } as const;

  const colors = ["#2563eb", "#16a34a", "#f59e0b"];

  const inputClass = "report-input";
  const cardClass = "report-panel";

  return (
    <main id="main-content" className="report-page">
      <div className="mx-auto max-w-5xl report-stack">
        <header className="section-heading">
          <h1>القراءة الموسّعة</h1>
          <p>اقرأ أثر الإيرادات والتكاليف على التدفق المالي وهامش الربح.</p>
        </header>

        {/* Inputs */}
        <section className={cardClass}>
          <h2 className="text-lg font-semibold mb-4">البيانات الأساسية</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div>
              <label htmlFor="revenue" className="text-sm font-medium">الإيرادات</label>
              <input id="revenue"
                type="number"
                min={0}
                value={revenue}
                onChange={(e) =>
                  setRevenue(Math.max(0, Number(e.target.value)))
                }
                className={inputClass}
              />
            </div>
            <div>
              <label htmlFor="costs" className="text-sm font-medium">التكاليف</label>
              <input id="costs"
                type="number"
                min={0}
                value={costs}
                onChange={(e) =>
                  setCosts(Math.max(0, Number(e.target.value)))
                }
                className={inputClass}
              />
            </div>
          </div>
        </section>

        {/* Cash Flow */}
        <section className={cardClass}>
          <h2 className="text-lg font-semibold mb-4">مؤشر التدفق المالي</h2>
          {revenue > 0 || costs > 0 ? <ResponsiveContainer width="100%" height={260}>
            <BarChart data={cashFlowChart}>
              <XAxis dataKey="name" />
              <YAxis />
              <Tooltip />
              <ReferenceLine y={0} stroke="#9ca3af" />
              <Bar name="القيمة" dataKey="value" radius={[6, 6, 0, 0]}>
                {cashFlowChart.map((_, i) => (
                  <Cell key={i} fill={colors[i]} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer> : <p className="empty-chart">أدخل الإيرادات أو التكاليف لعرض الرسم.</p>}
        </section>

        {/* Revenue Distribution */}
        <section className={cardClass}>
          <h2 className="text-lg font-semibold mb-4">
            توزيع افتراضي لمصادر الإيرادات
          </h2>
          <p className="muted mb-4 text-sm">يفترض المثال توزيع الإيرادات بنسبة ٦٠٪ و٢٥٪ و١٥٪. أدخل نسب منتجاتك الفعلية في التقرير المتقدم.</p>
          {revenue > 0 ? <ResponsiveContainer width="100%" height={260}>
            <BarChart data={revenueDistribution}>
              <XAxis dataKey="name" />
              <YAxis />
              <Tooltip />
              <Bar name="القيمة" dataKey="value" radius={[6, 6, 0, 0]}>
                {revenueDistribution.map((_, i) => (
                  <Cell key={i} fill={colors[i]} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer> : <p className="empty-chart">أدخل الإيرادات لعرض التوزيع الافتراضي.</p>}
        </section>

        {/* Performance Fragility */}
        <section
          className={cardClass}
        >
          <h2 className="text-lg font-semibold mb-2">
            مؤشر هشاشة الأداء
          </h2>

          <div className="text-2xl font-bold mb-3">
            {fragility === "متماسك" && "🟢 أداء متماسك"}
            {fragility === "حساس" && "🟡 أداء حساس"}
            {fragility === "هش" && "🔴 أداء هش"}
            {fragility === "غير قابل للتقييم" && "—"}
          </div>

          <p className="text-sm muted">
            {fragilityText[fragility]}
          </p>

          <p className="mt-3 text-xs muted">
            * في التحليل المتقدم يتم تحليل هشاشة الأداء بدقة أعلى وربطها بجودة
            الربح والاتجاه الزمني والمخاطر التشغيلية.
          </p>
        </section>

        {/* Notes Box – واحد فقط في أسفل الصفحة */}
        <NotesBox sectionTitle="القراءة الموسعة" />
      </div>
    </main>
  );
}
