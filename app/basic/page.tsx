"use client";

import { useState } from "react";
import Link from "next/link";
import styles from "@/app/reports.module.css";
import NotesBox from "@/app/components/NotesBox";
import { financialNumber } from "@/lib/financial-number";
import { usePeriodInputs } from "@/lib/use-period-inputs";

const money = new Intl.NumberFormat("ar-SA", { maximumFractionDigits: 2 });
const smallNumber = new Intl.NumberFormat("ar-SA", { maximumSignificantDigits: 2 });
const show = (n: number) => n !== 0 && Math.abs(n) < 0.01 ? smallNumber.format(n) : money.format(n);
const pct = (n: number) => show(n) + "٪";

export default function BasicAnalysisPage() {
  const { revenue, costs, setRevenue, setCosts } = usePeriodInputs();
  const [target, setTarget] = useState("");
  const parsedSales = financialNumber(revenue);
  const parsedCosts = financialNumber(costs);
  const complete = parsedSales !== null && parsedCosts !== null;
  const sales = parsedSales ?? 0;
  const spending = parsedCosts ?? 0;
  const profit = sales - spending;
  const margin = sales > 0 ? profit / sales * 100 : NaN;
  const costPerHundred = sales > 0 ? spending / sales * 100 : NaN;
  const targetRate = financialNumber(target, 0, 100);
  const targetValid = targetRate !== null;
  const ceiling = sales * (1 - (targetRate ?? 0) / 100);
  const difference = spending - ceiling;
  const targetGap = Math.abs(difference) < Number.EPSILON * Math.max(1, spending, ceiling) * 4 ? 0 : difference;
  const invalid = (revenue !== "" && parsedSales === null) || (costs !== "" && parsedCosts === null);

  return <main id="main-content" className={`report-page ${styles.page} ${styles.basic}`}>
    <div className={`mx-auto report-stack ${styles.workspace} ${styles.paired}`}>
      <header className={`section-heading ${styles.masthead}`}>
        <Link href="/#reports" className={styles.backlink}>تقارير الأداء المالي</Link>
        <h1>القراءة الأساسية</h1>
        <p>كم تبقّى من مبيعاتك بعد التكاليف؟ أدخل رقمين من الفترة نفسها وبالعملة نفسها.</p>
      </header>
      <section className={`report-panel ${styles.inputPanel}`}>
        <h2>بيانات الفترة</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div><label htmlFor="revenue">الإيرادات</label>
            <input id="revenue" type="text" inputMode="decimal" dir="auto" placeholder="مثل ١٠٬٠٠٠" className="report-input" value={revenue} aria-invalid={revenue !== "" && parsedSales === null || undefined} onChange={e => setRevenue(e.target.value)} /></div>
          <div><label htmlFor="costs">إجمالي التكاليف</label>
            <input id="costs" type="text" inputMode="decimal" dir="auto" placeholder="مثل ٨٬٠٠٠" className="report-input" value={costs} aria-invalid={costs !== "" && parsedCosts === null || undefined} onChange={e => setCosts(e.target.value)} /></div>
        </div>
        <p className="mt-3 text-sm muted">تشمل التكاليف ما يخص هذه الفترة من شراء وتشغيل وأجور وغيرها. ينتقل الرقمان معك بين التقارير داخل علامة التبويب هذه.</p>
      </section>
      {!complete ? <section className={`report-panel ${styles.resultPanel}`}>
        <h2>كيف أقرأ النتيجة؟</h2>
        <p role="status" className="mt-2">{invalid ? "تحقّق من المبلغ في الحقل المعلّم. استخدم رقمًا موجبًا أو صفرًا، مثل ١٬٢٠٠٫٥٠." : "أكمل الإيرادات والتكاليف لعرض نتيجتك. يمكنك إدخال صفر إذا لم توجد إيرادات أو تكاليف."}</p>
        <figure className={styles.example}>
          <figcaption>مثال على مبيعات بقيمة ١٠٠</figcaption>
          <div className={styles.splitBar} aria-hidden="true"><span style={{ width: "80%" }} /></div>
          <div className={styles.barLabels}><span>٨٠ تكاليف</span><span>٢٠ ربح</span></div>
        </figure>
      </section> : <>
        <section className={`report-panel ${styles.resultPanel}`} aria-labelledby="result-title">
          <h2 id="result-title">ماذا تعني أرقامك؟</h2>
          <dl className={styles.metrics}>
            <div><dt>{profit < 0 ? "خسارة الفترة" : "ربح الفترة"}</dt><dd className={profit > 0 ? "gain" : profit < 0 ? "loss" : ""}><bdi>{show(Math.abs(profit))}</bdi></dd></div>
            <div><dt>هامش الربح</dt><dd><bdi>{Number.isFinite(margin) ? pct(margin) : "غير معرّف"}</bdi></dd></div>
            <div><dt>حالة الفترة</dt><dd>{sales === 0 && spending === 0 ? "دون نشاط" : profit > 0 ? "ربح" : profit < 0 ? "خسارة" : "تعادل"}</dd></div>
          </dl>
          <p className="mt-4">{sales === 0
            ? spending > 0 ? "سجّلت تكاليف دون مبيعات. راجع إن كانت تكاليف الفترة تخص مبيعات ستُسجّل في فترة أخرى." : "لم تُسجّل مبيعات أو تكاليف في هذه الفترة."
            : !Number.isFinite(costPerHundred) || !Number.isFinite(margin) ? "الفارق بين المبلغين أكبر من نطاق عرض النسب. تحقق من وحدات القياس المدخلة." : <>من كل ١٠٠ من الإيرادات تستهلك التكاليف <bdi>{show(costPerHundred)}</bdi>.
              {" "}{profit < 0 ? <>تزيد التكلفة على المبيعات بمقدار <bdi>{show(Math.abs(margin))}</bdi> لكل ١٠٠.</> : profit > 0 ? <>يتبقّى لك <bdi>{show(margin)}</bdi> بعد التكاليف التي أدخلتها.</> : "غطّت المبيعات التكاليف بالكامل."}</>}</p>
          <p className="mt-2 text-sm muted">الربح محسوب من البنود التي أدخلتها. رصيد النقد يتأثر أيضًا بمواعيد التحصيل والسداد.</p>
        </section>
        {sales > 0 && <section className={`report-panel ${styles.fullWidth}`}>
          <h2>كم يمكن أن أنفق لتحقيق هامشي المستهدف؟</h2>
          <p className="mt-2 muted">اختر الهامش الذي تريده لنفس حجم الإيرادات لمعرفة الحد الأعلى للتكاليف.</p>
          <label htmlFor="target-margin" className="mt-3 block">هامش الربح المستهدف (٪)</label>
          <input id="target-margin" className="report-input sm:max-w-64" type="text" inputMode="decimal" dir="auto" placeholder="مثل ٢٥" value={target} onChange={e => setTarget(e.target.value)} />
          {target !== "" && <p role="status" className="mt-3">{targetValid
            ? <>سقف التكاليف لتحقيق هذا الهامش هو <strong><bdi>{show(ceiling)}</bdi></strong>. {targetGap > 0
              ? <>تحتاج إلى خفض التكاليف بمقدار <strong><bdi>{show(targetGap)}</bdi></strong> عند ثبات الإيرادات.</>
              : targetGap < 0 ? <>تكاليفك الحالية أقل من السقف بمقدار <bdi>{show(-targetGap)}</bdi>.</> : "تكاليفك الحالية عند السقف المستهدف."}</>
            : "اختر نسبة بين ٠٪ و١٠٠٪."}</p>}
        </section>}
      </>}
      <section className={`report-panel ${styles.nextReport}`}>
        <h2>هل تحسّن الربح عن الفترة الماضية؟</h2>
        <p className="mt-2 mb-4 muted">أضف أرقام الفترة السابقة لتعرف مقدار التغيّر وما يعود منه إلى المبيعات أو التكاليف.</p>
        <Link href="/intermediate" className="primary-button">قارن فترتين</Link>
      </section>
      <NotesBox sectionTitle="ملاحظاتك حول القراءة الأساسية" />
    </div>
  </main>;
}
