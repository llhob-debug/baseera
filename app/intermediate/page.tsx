"use client";

import { useState } from "react";
import Link from "next/link";
import styles from "@/app/reports.module.css";
import NotesBox from "@/app/components/NotesBox";
import { financialNumber as readAmount } from "@/lib/financial-number";
import { usePeriodInputs } from "@/lib/use-period-inputs";

const amount = new Intl.NumberFormat("ar-SA", { maximumFractionDigits: 2 });
const smallAmount = new Intl.NumberFormat("ar-SA", { maximumSignificantDigits: 2 });

function format(value: number) {
  return value !== 0 && Math.abs(value) < 0.01 ? smallAmount.format(value) : amount.format(value);
}

function signed(value: number) {
  return value > 0 ? "+" + format(value) : format(value);
}

function difference(a: number, b: number) {
  // Round at the precision of the entered operands, so 1.2 − 1.1 and 1.1 − 1 agree.
  const precision = Math.max(decimalPlaces(a), decimalPlaces(b));
  return precision <= 100 ? Number((a - b).toFixed(precision)) : a - b;
}

function decimalPlaces(value: number) {
  const [mantissa, exponent] = String(value).split("e");
  const digits = mantissa.split(".")[1]?.length ?? 0;
  return Math.max(0, digits - Number(exponent ?? 0));
}

function readPeriod(revenueInput: string, costsInput: string) {
  const revenue = readAmount(revenueInput);
  const costs = readAmount(costsInput);
  if (revenue === null || costs === null) return null;
  const result = difference(revenue, costs);
  const ratio = revenue > 0 ? (result / revenue) * 100 : null;
  return { revenue, costs, result, margin: ratio !== null && Number.isFinite(ratio) ? ratio : null };
}

type Period = NonNullable<ReturnType<typeof readPeriod>>;

function nextStep(now: Period, previous: Period) {
  const change = difference(now.result, previous.result);
  if (change < 0) return "للعودة إلى نتيجة الفترة السابقة مع ثبات التكاليف الحالية، تحتاج إلى إيرادات إضافية قدرها " + format(-change) + ".";
  if (now.result < 0) return "ما زالت التكاليف تتجاوز الإيرادات. تغطية الفجوة تحتاج إلى إيرادات إضافية قدرها " + format(-now.result) + " إذا ثبتت التكاليف.";
  if (change > 0 && now.margin !== null && previous.margin !== null && now.margin < previous.margin)
    return "تحسنت النتيجة بالمبلغ وتراجع الهامش. راجع تكلفة كل عملية بيع لمعرفة سبب انخفاض العائد من كل مئة من الإيرادات.";
  if (change > 0 && now.revenue > previous.revenue)
    return "راجع عدد المبيعات ومتوسط سعر البيع لتعرف أيهما ساهم في زيادة الإيرادات، وهل يمكن تكرار هذه الزيادة.";
  if (change > 0) return "افحص بنود التكاليف التي انخفضت. تحقّق مما إذا كان الوفر متكررًا أو ناتجًا عن تأجيل مصروف إلى الفترة القادمة.";
  if (now.revenue !== previous.revenue) return "تغيّرت الإيرادات والتكاليف بالمقدار نفسه، فبقيت النتيجة ثابتة. قارن هوامش الفترتين لتعرف كم احتفظ النشاط من إيراداته.";
  return "تطابقت المجاميع في الفترتين. قارن تفاصيل المبيعات وبنود المصروفات إذا أردت معرفة ما إذا عوّض تغيرُ بندٍ تغيرَ بندٍ آخر.";
}

function MoneyField({ id, label, value, setValue, readOnly }: {
  id: string; label: string; value: string; setValue: (value: string) => void; readOnly: boolean;
}) {
  const invalid = value !== "" && readAmount(value) === null;
  return <div className="min-w-0">
    <label className="text-sm font-semibold" htmlFor={id}>{label}</label>
    <input className="report-input" id={id} type="text" dir="auto" inputMode="decimal"
      readOnly={readOnly} value={value} placeholder="٠" aria-invalid={invalid || undefined}
      aria-describedby={invalid ? id + "-error" : undefined} onChange={(e) => setValue(e.target.value)} />
    {invalid && <p id={id + "-error"} className="mt-1 text-sm loss">أدخل مبلغًا موجبًا أو صفرًا ضمن النطاق الحسابي.</p>}
  </div>;
}

function Comparison({ now, previous }: { now: Period; previous: Period }) {
  const salesEffect = difference(now.revenue, previous.revenue);
  const costEffect = difference(previous.costs, now.costs);
  const change = difference(now.result, previous.result);
  const points = now.margin !== null && previous.margin !== null ? difference(now.margin, previous.margin) : null;
  const drivers = [
    { label: "أثر تغيّر الإيرادات", effect: salesEffect },
    { label: "أثر تغيّر التكاليف", effect: costEffect },
  ];
  const largest = Math.max(Math.abs(salesEffect), Math.abs(costEffect));
  return <>
    <section className={`report-panel ${styles.fullWidth}`} aria-labelledby="comparison-heading">
      <h2 id="comparison-heading">ما الذي غيّر نتيجة النشاط؟</h2>
      <p className="my-3 text-lg font-bold">
        {change === 0 ? "بقيت النتيجة ثابتة" : (change > 0 ? "تحسّنت النتيجة بمقدار " : "تراجعت النتيجة بمقدار ") + format(Math.abs(change))}
      </p>
      <div className="grid gap-4 sm:grid-cols-2">
        {drivers.map(({ label, effect }) => <div key={label} className="rounded-lg bg-[var(--soft)] p-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <span className="text-sm">{label}</span>
            <bdi className={"font-bold " + (effect > 0 ? "gain" : effect < 0 ? "loss" : "")}>{signed(effect)}</bdi>
          </div>
          <div aria-hidden="true" className="mt-2 h-1.5 overflow-hidden rounded-full bg-[var(--line)]">
            <div className="h-full rounded-full" style={{
              width: (largest ? 100 * Math.abs(effect) / largest : 0) + "%",
              backgroundColor: effect < 0 ? "var(--loss)" : "var(--gain)",
            }} />
          </div>
        </div>)}
      </div>
      <p className="muted mt-3 text-sm">الزيادة في الإيرادات ترفع النتيجة، والزيادة في التكاليف تخفضها. مجموع الأثرين يساوي التغيّر بين الفترتين.</p>
      <h3 className="mb-1 mt-5 font-bold">ما الذي يستحق المراجعة؟</h3>
      <p>{nextStep(now, previous)}</p>
    </section>

    <section className={`report-panel ${styles.fullWidth}`} aria-labelledby="period-details">
      <h2 id="period-details">تفاصيل المقارنة</h2>
      <div className="mt-3 overflow-x-auto">
        <table className="w-full text-start text-sm">
          <caption className="sr-only">المبالغ والهامش في الفترتين السابقة والحالية</caption>
          <thead><tr className="muted">
            <th className="p-2 text-start" scope="col">المؤشر</th><th className="p-2" scope="col">السابقة</th>
            <th className="p-2" scope="col">الحالية</th><th className="p-2" scope="col">التغيّر</th>
          </tr></thead>
          <tbody>{[
            { label: "الإيرادات", prev: format(previous.revenue), cur: format(now.revenue), delta: signed(salesEffect) },
            { label: "التكاليف", prev: format(previous.costs), cur: format(now.costs), delta: signed(difference(now.costs, previous.costs)) },
            { label: "النتيجة", prev: format(previous.result), cur: format(now.result), delta: signed(change) },
            { label: "الهامش", prev: previous.margin === null ? "—" : format(previous.margin) + "٪",
              cur: now.margin === null ? "—" : format(now.margin) + "٪", delta: points === null ? "—" : signed(points) + " نقطة" },
          ].map(({ label, prev, cur, delta }) => <tr key={label} className="border-t border-[var(--line)]">
            <th scope="row" className="p-2 text-start font-semibold">{label}</th>
            <td className="p-2 text-center"><bdi>{prev}</bdi></td><td className="p-2 text-center"><bdi>{cur}</bdi></td>
            <td className="p-2 text-center"><bdi>{delta}</bdi></td>
          </tr>)}</tbody>
        </table>
      </div>
      <p className="mt-2 text-sm muted">فرق الهامش معروض بالنقاط المئوية.{points === null && " يتطلب حسابه إيرادات موجبة في كلتا الفترتين."}</p>
    </section>
  </>;
}

export default function IntermediateAnalysisPage() {
  const { revenue, costs, setRevenue, setCosts } = usePeriodInputs();
  const [previousRevenue, setPreviousRevenue] = useState("");
  const [previousCosts, setPreviousCosts] = useState("");
  const [sample, setSample] = useState(false);
  const fields = [
    { id: "revenue", label: "إيرادات الفترة الحالية", value: sample ? "1200" : revenue, setValue: setRevenue },
    { id: "costs", label: "تكاليف الفترة الحالية", value: sample ? "1080" : costs, setValue: setCosts },
    { id: "previous-revenue", label: "إيرادات الفترة السابقة", value: sample ? "1000" : previousRevenue, setValue: setPreviousRevenue },
    { id: "previous-costs", label: "تكاليف الفترة السابقة", value: sample ? "800" : previousCosts, setValue: setPreviousCosts },
  ];
  const now = readPeriod(fields[0].value, fields[1].value);
  const previous = readPeriod(fields[2].value, fields[3].value);
  return <main id="main-content" className={`report-page ${styles.page} ${styles.comparison}`}>
    <div className={`mx-auto report-stack ${styles.workspace} ${styles.paired}`}>
      <header className={`section-heading ${styles.masthead}`}>
        <Link href="/#reports" className={styles.backlink}>تقارير الأداء المالي</Link>
        <h1>القراءة الموسّعة</h1>
        <p>قارن نتيجتي فترتين واعرف كم أضاف تغيّر الإيرادات وكم استهلك تغيّر التكاليف.</p>
      </header>
      <section className={`report-panel ${styles.inputPanel}`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2>بيانات الفترتين</h2>
          {(sample || fields.every((f) => f.value === "")) && <button className="secondary-button px-3 py-2 text-sm"
            onClick={() => setSample(!sample)}>{sample ? "العودة إلى بياناتي" : "جرّب مثالًا بالأرقام"}</button>}
        </div>
        {sample && <p role="status" className="my-2 font-semibold text-[var(--accent)]">تُعرض الآن أرقام مثال توضيحي.</p>}
        <p className="mb-4 mt-2 text-sm muted">اختر فترتين متساويتين في المدة، مثل شهرين، واستخدم العملة نفسها وبنود التكاليف نفسها. أدخل الصفر عند انعدام المبلغ.</p>
        <div className={styles.periods}>
          {[{ name: "الفترة الحالية", items: fields.slice(0, 2) }, { name: "الفترة السابقة", items: fields.slice(2) }].map(period =>
            <fieldset key={period.name} className={styles.period}>
              <legend>{period.name}</legend>
              {period.items.map(field => <MoneyField key={field.id} {...field} readOnly={sample} />)}
            </fieldset>
          )}
        </div>
      </section>
      <section className={`report-panel ${styles.resultPanel}`} aria-labelledby="current-result">
        <h2 id="current-result">نتيجة الفترة الحالية</h2>
        {now ? <>
          <dl className={styles.metrics}>
            <div><dt className="muted text-sm">{now.result < 0 ? "الخسارة" : now.result > 0 ? "الربح" : "النتيجة"}</dt>
              <dd className={"text-2xl font-bold " + (now.result < 0 ? "loss" : now.result > 0 ? "gain" : "")}><bdi>{format(Math.abs(now.result))}</bdi></dd></div>
            <div><dt className="muted text-sm">الهامش</dt><dd className="text-2xl font-bold"><bdi>{now.margin === null ? "—" : format(now.margin) + "٪"}</bdi></dd></div>
          </dl>
          <p className="mt-3 text-sm muted">النتيجة تساوي الإيرادات مطروحًا منها التكاليف التي أدخلتها. {now.margin === null ? "يتطلب حساب الهامش إيرادات موجبة." : "الهامش هو نسبة هذه النتيجة إلى الإيرادات."}</p>
          {!previous && <p className="mt-3">أكمل إيرادات وتكاليف الفترة السابقة لتعرف ما الذي تغيّر.</p>}
        </> : <>
          <p className="empty-chart mt-3">أدخل إيرادات وتكاليف الفترة الحالية لعرض نتيجتها وهامشها.</p>
          <dl className={styles.formulas}>
            <div><dt>نتيجة الفترة</dt><dd>الإيرادات − التكاليف</dd></div>
            <div><dt>هامش الربح</dt><dd>(نتيجة الفترة ÷ الإيرادات) × ١٠٠٪</dd></div>
          </dl>
        </>}
      </section>
      {now && previous && <Comparison now={now} previous={previous} />}
      <NotesBox sectionTitle="القراءة الموسعة" />
    </div>
  </main>;
}
