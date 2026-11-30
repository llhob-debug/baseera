"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import NotesBox from "@/app/components/NotesBox";

export default function BasicAnalysisPage() {
  /* ===== Theme ===== */
  const [mounted, setMounted] = useState(false);
  const [darkMode, setDarkMode] = useState(true);

  useEffect(() => {
    const saved = localStorage.getItem("theme");
    if (saved) setDarkMode(saved === "dark");
    setMounted(true);
  }, []);

  useEffect(() => {
    if (mounted) {
      localStorage.setItem("theme", darkMode ? "dark" : "light");
    }
  }, [darkMode, mounted]);

  /* ===== Inputs ===== */
  const [revenue, setRevenue] = useState<number>(0);
  const [costs, setCosts] = useState<number>(0);

  /* ===== Calculations ===== */
  const profit = revenue - costs;
  const margin = revenue > 0 ? Math.round((profit / revenue) * 100) : 0;

  /* ===== Guidance ===== */
  let guidance =
    "أدخل الإيرادات والتكاليف لعرض قراءة تجريبية مبسطة للوضع المالي الحالي.";

  if (revenue > 0) {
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

  if (!mounted) return null;

  const cardClass = `rounded-2xl p-4 sm:p-6 shadow ${
    darkMode ? "bg-gray-900" : "bg-white"
  }`;

  const inputClass = `w-full rounded-lg border px-4 py-2 mt-1 focus-visible:ring-2 focus-visible:ring-blue-500 ${
    darkMode
      ? "bg-gray-800 border-gray-700 text-white placeholder-gray-400"
      : "bg-white border-gray-300 text-gray-900 placeholder-gray-500"
  }`;

  return (
    <main id="main-content"
      className={`report-page min-h-screen px-4 py-6 sm:px-6 sm:py-10 ${
        darkMode ? "bg-gray-800 text-gray-100" : "bg-gray-100 text-gray-900"
      }`}
    >
      <div className="mx-auto max-w-4xl space-y-12">
        {/* Header */}
        <header className="flex flex-wrap items-center justify-between gap-y-3">
          <div className="flex items-center gap-4">
            <Image
              className="h-auto w-20 shrink-0 sm:w-28"
              src="/brand/logo.png"
              alt="بصيرة"
              width={140}
              height={140}
              priority
            />
            <div>
              <h1 className="text-2xl font-bold">القراءة الأساسية</h1>
              <p className="text-sm text-gray-400 mt-1">
                قراءة سريعة لحالة واحدة دون تحليل زمني أو سيناريوهات
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              onClick={() => setDarkMode(!darkMode)}
              className={`rounded-lg border px-4 py-2 text-sm ${
                darkMode ? "hover:bg-gray-700" : "hover:bg-gray-200"
              }`}
            >
              {darkMode ? "🌙 داكن" : "☀️ فاتح"}
            </button>

            <Link
              href="/"
              className="rounded-lg bg-black px-4 py-2 text-sm text-white hover:bg-gray-900"
            >
              العودة
            </Link>
          </div>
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
            <div className="text-sm text-gray-400">النتيجة</div>
            <div
              className={`text-2xl font-bold ${
                profit > 0
                  ? "text-green-400"
                  : profit < 0
                  ? "text-red-400"
                  : ""
              }`}
            >
              {profit.toLocaleString("ar-SA")}
            </div>
          </div>

          <div className={cardClass}>
            <div className="text-sm text-gray-400">الهامش التقريبي %</div>
            <div className="text-2xl font-bold">{margin}%</div>
          </div>

          <div className={cardClass}>
            <div className="text-sm text-gray-400">الحالة</div>
            <div className="text-lg font-semibold">
              {profit > 0 ? "فائض" : profit === 0 ? "تعادل" : "عجز"}
            </div>
          </div>
        </section>

        {/* Guidance */}
        <section className={cardClass}>
          <h2 className="text-lg font-semibold mb-2">قراءة إرشادية</h2>
          <p className={darkMode ? "text-gray-300" : "text-gray-700"}>
            {guidance}
          </p>
          <p
            className={`mt-3 text-sm ${
              darkMode ? "text-gray-400" : "text-gray-600"
            }`}
          >
            هذه القراءة لأغراض تجريبية فقط ولا تمثل توصية مالية أو استثمارية.
          </p>
        </section>

        {/* ✅ Notes Box — واحد فقط في أسفل الصفحة */}
        <NotesBox sectionTitle="ملاحظاتك حول القراءة الأساسية" />

        {/* CTA */}
        <section
          className={`rounded-2xl p-4 sm:p-6 border ${
            darkMode
              ? "bg-gray-900 border-gray-700"
              : "bg-white border-gray-300"
          }`}
        >
          <h3 className="text-lg font-semibold mb-2">
            هل ترغب في استكشاف قراءة موسعة؟
          </h3>
          <p
            className={`text-sm mb-4 ${
              darkMode ? "text-gray-300" : "text-gray-600"
            }`}
          >
            المستوى التالي يضيف أبعادًا تشخيصية أوسع.
          </p>

          <Link
            href="/intermediate"
            className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-6 py-3 text-white font-semibold hover:bg-blue-800 transition"
          >
            📈 استكشاف القراءة الموسعة
          </Link>
        </section>
      </div>
    </main>
  );
}
