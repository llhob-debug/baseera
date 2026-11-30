"use client";

import { useState } from "react";
import Link from "next/link";
import NotesBox from "@/app/components/NotesBox";

export default function BasicAnalysisPage() {
  /* ===== Inputs ===== */
  const [revenue, setRevenue] = useState<number>(0);
  const [costs, setCosts] = useState<number>(0);

  /* ===== Calculations ===== */
  const profit = revenue - costs;
  const margin = revenue > 0 ? Math.round((profit / revenue) * 100) : 0;

  /* ===== Guidance ===== */
  let guidance =
    "أدخل الإيرادات والتكاليف لعرض قراءة تجريبية مبسطة للوضع المالي الحالي.";

  if (revenue > 0 || costs > 0) {
    if (profit > 0) {
      guidance =
        "تشير القيم المدخلة إلى وجود فائض تشغيلي وفق قراءة توضيحية مبسطة لهذه الفترة.";
    } else if (profit === 0) {
      guidance =
        "تشير القيم المدخلة إلى نقطة تعادل بين الإيرادات والتكاليف ضمن قراءة أساسية.";
    } else {
      guidance =
        "تشير القيم المدخلة إلى أن التكاليف تتجاوز الإيرادات وفق قراءة أولية غير تفصيلية.";
    }
  }

  const inputClass = "report-input";
  const cardClass = "report-panel";

  return (
    <main id="main-content" className="report-page">
      <div className="mx-auto max-w-4xl report-stack">
        <header className="section-heading">
          <h1>القراءة الأساسية</h1>
          <p>أدخل إيرادات الفترة وتكاليفها لحساب صافي الربح وهامشه.</p>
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

        {/* Results */}
        <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className={cardClass}>
            <div className="text-sm muted">النتيجة</div>
            <div
              className={`text-2xl font-bold ${
                profit > 0
                  ? "gain"
                  : profit < 0
                  ? "loss"
                  : ""
              }`}
            >
              {profit.toLocaleString("ar-SA")}
            </div>
          </div>

          <div className={cardClass}>
            <div className="text-sm muted">هامش الربح</div>
            <div className="text-2xl font-bold">{revenue > 0 ? margin + "%" : "—"}</div>
          </div>

          <div className={cardClass}>
            <div className="text-sm muted">الحالة</div>
            <div className="text-lg font-semibold">
              {revenue === 0 && costs === 0 ? "بانتظار البيانات" : profit > 0 ? "فائض" : profit === 0 ? "تعادل" : "عجز"}
            </div>
          </div>
        </section>

        {/* Guidance */}
        <section className={cardClass}>
          <h2 className="text-lg font-semibold mb-2">قراءة إرشادية</h2>
          <p>
            {guidance}
          </p>
          <p
            className="mt-3 text-sm muted"
          >
            هذه القراءة لأغراض تجريبية فقط ولا تمثل توصية مالية أو استثمارية.
          </p>
        </section>

        {/* ✅ Notes Box — واحد فقط في أسفل الصفحة */}
        <NotesBox sectionTitle="ملاحظاتك حول القراءة الأساسية" />

        {/* CTA */}
        <section
          className={cardClass}
        >
          <h3 className="text-lg font-semibold mb-2">
            هل ترغب في استكشاف قراءة موسعة؟
          </h3>
          <p
            className="text-sm mb-4 muted"
          >
            المستوى التالي يضيف أبعادًا تشخيصية أوسع.
          </p>

          <Link
            href="/intermediate"
            className="primary-button"
          >
            استكشاف القراءة الموسعة
          </Link>
        </section>
      </div>
    </main>
  );
}
