"use client";

import Image from "next/image";
import { useState, type CSSProperties } from "react";
import { Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import Link from "next/link";
import styles from "@/app/reports.module.css";
import NotesBox from "@/app/components/NotesBox";
import { financialNumber as read } from "@/lib/financial-number";
import { usePeriodInputs } from "@/lib/use-period-inputs";

const amountFormat = new Intl.NumberFormat("ar-SA", { maximumFractionDigits: 2 });
const percentFormat = new Intl.NumberFormat("ar-SA", { style: "percent", maximumFractionDigits: 2 });
const tinyFormat = new Intl.NumberFormat("ar-SA", { maximumSignificantDigits: 3 });
function money(value: number) {
  if (!Number.isFinite(value)) return "خارج النطاق العددي";
  if (value !== 0 && Math.abs(value) < 0.01) return tinyFormat.format(value);
  return amountFormat.format(value === 0 ? 0 : value);
}
function percent(ratio: number) {
  if (!Number.isFinite(ratio * 100)) return "خارج النطاق العددي";
  return ratio !== 0 && Math.abs(ratio) < 0.0001 ? money(ratio * 100) + "٪" : percentFormat.format(ratio);
}
const signed = (value: number) => value > 0 ? "+" + money(value) : money(value);

// Subtract at the operands' decimal precision, including currencies with more than two places.
function difference(a: number, b: number) {
  const digits = (value: number) => {
    const [mantissa, exponent = "0"] = String(value).split("e");
    return Math.max(0, (mantissa.split(".")[1]?.length ?? 0) - Number(exponent));
  };
  const precision = Math.max(digits(a), digits(b));
  return precision <= 100 ? Number((a - b).toFixed(precision)) : a - b;
}
function modeledDifference(a: number, b: number) {
  const delta = difference(a, b);
  return Math.abs(delta) <= Math.max(Math.abs(a), Math.abs(b)) * Number.EPSILON * 2 ? 0 : delta;
}

function AmountField({ id, label, value, set, min = 0, max, placeholder }: {
  id: string; label: string; value: string; set: (v: string) => void;
  min?: number; max?: number; placeholder?: string;
}) {
  const invalid = value !== "" && read(value, min, max) === null;
  return <div><label className="text-sm font-medium" htmlFor={id}>{label}</label>
    <input className="report-input" id={id} type="text" inputMode="decimal" dir="auto"
      value={value} placeholder={placeholder} onChange={e => set(e.target.value)} aria-invalid={invalid || undefined}
      aria-describedby={invalid ? id + "-error" : undefined} />
    {invalid && <p id={id + "-error"} className="loss text-sm">{max === undefined ? "أدخل عددًا صالحًا بقيمة " + money(min) + " أو أكثر" : "النطاق المقبول من " + money(min) + " إلى " + money(max)}.</p>}
  </div>;
}

function Metric({ label, value, tone }: { label: string; value: string; tone?: string }) {
  return <div className={styles.metricCell}>
    <dt className="text-sm muted">{label}</dt><dd className={"mt-1 break-words text-xl font-bold " + (tone ?? "")}><bdi>{value}</bdi></dd>
  </div>;
}

const tone = (value: number) => value < 0 ? "loss" : value > 0 ? "gain" : "";
const series = { revenue: "var(--series-revenue)", costs: "var(--series-costs)", profit: "var(--series-profit)" };
const chartTick = (value: number) => amountFormat.format(value);
type Period = { id: number; name: string; revenue: string; costs: string };
type Product = { id: number; name: string; share: string };
type Driver = "volume" | "price" | "unitCost" | "fixed";
const drivers: { key: Driver; label: string }[] = [
  { key: "volume", label: "حجم الوحدات المبيعة ٪" },
  { key: "price", label: "متوسط سعر الوحدة ٪" },
  { key: "unitCost", label: "التكلفة المتغيرة للوحدة ٪" },
  { key: "fixed", label: "التكاليف الثابتة الإجمالية ٪" },
];
const presets = [
  { name: "الأساس", rates: { volume: "0", price: "0", unitCost: "0", fixed: "0" } },
  { name: "ضغط", rates: { volume: "-15", price: "0", unitCost: "20", fixed: "20" } },
  { name: "متحفظ", rates: { volume: "0", price: "0", unitCost: "5", fixed: "5" } },
  { name: "متفائل", rates: { volume: "10", price: "0", unitCost: "-5", fixed: "-5" } },
];

function costModel(revenue: number, costs: number, fixed: number | null) {
  if (revenue <= 0 || fixed === null || fixed > costs) return null;
  const variable = difference(costs, fixed);
  const contribution = difference(revenue, variable);
  const ratio = contribution / revenue;
  return Number.isFinite(ratio) ? { variable, fixed, contribution, ratio } : null;
}

function simulate(revenue: number, model: NonNullable<ReturnType<typeof costModel>>, rates: Record<Driver, string>) {
  const changes = drivers.map(({ key }) => read(rates[key], -100));
  if (changes.some(v => v === null)) return null;
  const [volume, price, unitCost, fixedRate] = changes.map(v => Number(v) / 100);
  const nextRevenue = revenue * (1 + volume) * (1 + price);
  const nextVariable = model.variable * (1 + volume) * (1 + unitCost);
  const nextFixed = model.fixed * (1 + fixedRate);
  const bridge = [
    ["تغيّر حجم المبيعات", model.contribution * volume],
    ["تغيّر السعر عند الحجم الجديد", revenue * (1 + volume) * price],
    ["تغيّر تكلفة الوحدة عند الحجم الجديد", -model.variable * (1 + volume) * unitCost],
    ["تغيّر التكاليف الثابتة", -model.fixed * fixedRate],
  ] as const;
  const profit = nextRevenue - nextVariable - nextFixed;
  return [nextRevenue, nextVariable, nextFixed, profit, ...bridge.map(([, value]) => value)].every(Number.isFinite)
    ? { revenue: nextRevenue, variable: nextVariable, fixed: nextFixed, profit, bridge } : null;
}

export default function DataPage() {
  const { revenue: revenueText, costs: costsText, setRevenue, setCosts } = usePeriodInputs();
  const [fixedText, setFixed] = useState("");
  const [targetText, setTarget] = useState("");
  const [sensitivity, setSensitivity] = useState(5);
  const [rates, setRates] = useState(presets[0].rates);
  const [periods, setPeriods] = useState<Period[]>(["يناير", "فبراير", "مارس", "أبريل"].map((name, index) =>
    ({ id: index + 1, name, revenue: "", costs: "" })));
  const [products, setProducts] = useState<Product[]>([{ id: 1, name: "", share: "" }]);
  const [pdfMode, setPdfMode] = useState(false);
  const [pdfError, setPdfError] = useState("");

  const revenue = read(revenueText), costs = read(costsText);
  const base = revenue === null || costs === null ? null : { revenue, costs, profit: difference(revenue, costs) };
  const fixed = read(fixedText, 0, costs ?? undefined);
  const model = base && costModel(base.revenue, base.costs, fixed);
  const breakEven = model && model.ratio > 0 ? model.fixed / model.ratio : null;
  const target = read(targetText);
  const targetSales = target !== null && model && model.ratio > 0 ? (model.fixed + target) / model.ratio : null;
  const projected = base && model && simulate(base.revenue, model, rates);
  const completed = periods.flatMap(row => {
    const r = read(row.revenue), c = read(row.costs);
    return r === null || c === null ? [] : [{ name: row.name.trim() || "فترة " + money(row.id), revenue: r, costs: c, profit: difference(r, c) }];
  });
  const previous = completed.at(-2), latest = completed.at(-1);
  const shares = products.flatMap(row => {
    const share = read(row.share, 0, 100);
    return share === null ? [] : [{ name: row.name.trim() || "منتج " + money(row.id), share }];
  });
  const allocated = shares.reduce((sum, item) => sum + item.share, 0);
  const invalidShares = products.some(row => row.share !== "" && read(row.share, 0, 100) === null) || allocated > 100 + 1e-8;
  const leading = shares.filter(item => item.share > 0).sort((a, b) => b.share - a.share)[0];
  const sensitivityRows = base ? [
    { label: "انخفاض الإيرادات", delta: -base.revenue * sensitivity / 100 },
    { label: "ارتفاع الإيرادات", delta: base.revenue * sensitivity / 100 },
    { label: "انخفاض التكاليف", delta: base.costs * sensitivity / 100 },
    { label: "ارتفاع التكاليف", delta: -base.costs * sensitivity / 100 },
  ] : [];

  function updatePeriod(id: number, key: "name" | "revenue" | "costs", value: string) {
    setPeriods(rows => rows.map(row => row.id === id ? { ...row, [key]: value } : row));
  }
  function updateProduct(id: number, key: "name" | "share", value: string) {
    setProducts(rows => rows.map(row => row.id === id ? { ...row, [key]: value } : row));
  }
  async function exportPDF() {
    if (pdfMode) return;
    setPdfMode(true);
    setPdfError("");
    try {
      const { exportReport } = await import("@/lib/export-report");
      await new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
      const element = document.getElementById("report");
      if (element) await exportReport(element);
    } catch { setPdfError("تعذّر إنشاء ملف PDF. أعد المحاولة."); }
    finally { setPdfMode(false); }
  }

  return <main id="main-content" className={`report-page ${styles.page} ${styles.advanced}`}>
    <div id="report" className={`mx-auto report-stack ${styles.workspace} ${styles.advancedGrid}`}
      style={{ "--rail-rows": base ? 8 : 7 } as CSSProperties} data-capture={pdfMode || undefined}>
      <header className={`section-heading report-heading ${styles.masthead}`}>
        <div>{pdfMode && <Image src="/brand/logo.png" alt="بصيرة" width={110} height={74} unoptimized />}
          <Link href="/#reports" className={styles.backlink} data-html2canvas-ignore>تقارير الأداء المالي</Link>
          <h1>تحليل الأداء المالي المتقدم</h1>
          <p>احسب المبيعات اللازمة للتعادل أو لربح مستهدف، واختبر أثر السعر والحجم والتكلفة على نتيجتك.</p>
        </div>
        <button className="primary-button" onClick={exportPDF} disabled={pdfMode} data-html2canvas-ignore>
          {pdfMode ? "جارٍ إعداد التقرير…" : "تصدير PDF"}
        </button>
        {pdfError && <p role="alert" className="loss">{pdfError}</p>}
      </header>
      <nav className={`report-jumps ${styles.contents}`} aria-label="أقسام التقرير المتقدم" data-html2canvas-ignore>
        <strong>أقسام التقرير</strong>
        <a href="#inputs">البيانات</a><a href="#summary">الملخص</a><a href="#threshold">التعادل والهدف</a>
        <a href="#scenarios">السيناريوهات</a><a href="#periods">الفترات</a><a href="#products">المنتجات</a>
      </nav>
      <section id="inputs" className={`report-panel ${styles.inputPanel}`}>
        <h2>البيانات الأساسية</h2>
        <p className="muted mt-1 mb-4">استخدم فترة واحدة وعملة واحدة لجميع المبالغ. اكتب صفرًا إذا كان المبلغ صفرًا.</p>
        <div className="grid gap-4 sm:grid-cols-3">
          <AmountField id="revenue" label="الإيرادات" value={revenueText} set={setRevenue} />
          <AmountField id="costs" label="التكاليف" value={costsText} set={setCosts} />
          <AmountField id="fixed-costs" label="منها تكاليف ثابتة (اختياري)" value={fixedText} set={setFixed} max={costs ?? undefined} />
        </div>
        <p className="muted mt-3 text-sm">أدخل في الحقل الأخير الجزء الثابت من إجمالي التكاليف، مثل إيجار الفترة. يستخدم النموذج المتبقي بوصفه تكلفة متغيرة مع حجم المبيعات.</p>
      </section>
      <section id="summary" className={`report-panel ${styles.resultPanel}`}>
        <h2>الملخص التنفيذي</h2>
        {base ? <>
          <dl className="my-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
            <Metric label="نتيجة الفترة حسب التكاليف المدخلة" value={money(base.profit)} tone={tone(base.profit)} />
            <Metric label="هامش النتيجة من الإيرادات" value={base.revenue > 0 ? percent(base.profit / base.revenue) : "غير معرّف"} />
            <Metric label="التكاليف لكل ١٠٠ من الإيرادات" value={base.revenue > 0 ? money(base.costs / base.revenue * 100) : "غير معرّف"} />
          </dl>
          <p>{base.profit > 0 ? "غطّت الإيرادات تكاليف الفترة وتبقّى " + money(base.profit) + "."
            : base.profit < 0 ? "تجاوزت التكاليف الإيرادات بمقدار " + money(-base.profit) + ". عند ثبات الإيرادات، يتطلب إغلاق الفجوة خفض التكاليف بهذا المبلغ."
            : base.revenue > 0 ? "غطّت الإيرادات التكاليف بالكامل لهذه الفترة." : "سجّلت الفترة صفر إيرادات وصفر تكاليف."}
            {base.revenue === 0 && " يلزم وجود إيرادات لحساب نسب الهامش."}</p>
          <p className="muted mt-2 text-sm">تساوي النتيجة الإيرادات مطروحًا منها التكاليف المدخلة. قياس السيولة يتطلب بيانات المقبوضات والمدفوعات الفعلية.</p>
        </> : <p className="empty-chart mt-3">أدخل الإيرادات والتكاليف أعلاه لعرض نتيجة الفترة وهامشها.</p>}
      </section>
      <section id="threshold" className="report-panel">
        <h2>كم مبيعاتك اللازمة للتعادل أو لتحقيق هدفك؟</h2>
        <p className="muted mt-1 mb-4">يفترض الحساب ثبات السعر ومزيج المنتجات والتكلفة المتغيرة للوحدة والتكاليف الثابتة ضمن نطاق النشاط المدروس.</p>
        <div className="max-w-md"><AmountField id="target-profit" label="ربح الفترة المستهدف (اختياري)" value={targetText} set={setTarget} /></div>
        {model && base ? <>
          <dl className="my-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
            <Metric label="التكاليف المتغيرة" value={money(model.variable)} />
            <Metric label="هامش المساهمة" value={percent(model.ratio)} />
            <Metric label="مبيعات التعادل" value={breakEven !== null ? money(breakEven) : model.fixed > 0 ? "غير ممكنة" : model.ratio === 0 ? "أي حجم" : "صفر فقط"} />
          </dl>
          {breakEven !== null ? <p>{modeledDifference(base.revenue, breakEven) > 0
            ? "يمكن أن تنخفض المبيعات بمقدار " + money(base.revenue - breakEven) + " (" + percent((base.revenue - breakEven) / base.revenue) + ") قبل الوصول إلى التعادل."
            : modeledDifference(base.revenue, breakEven) < 0 ? "لبلوغ التعادل تحتاج إلى مبيعات إضافية قدرها " + money(breakEven - base.revenue) + "، أي زيادة " + percent((breakEven - base.revenue) / base.revenue) + " على المبيعات الحالية."
            : "المبيعات الحالية عند نقطة التعادل."}</p>
            : <p className="caution">{model.ratio < 0 ? "تزيد التكلفة المتغيرة على الإيراد، فتتسع الخسارة مع كل زيادة في حجم المبيعات." : "تستهلك التكلفة المتغيرة كامل الإيراد، فلا تتولّد مساهمة لتغطية تكلفة ثابتة أو ربح موجب."}</p>}
          {target !== null && <p className="mt-3">{targetSales !== null ? "لتحقيق ربح " + money(target) + " تحتاج إلى مبيعات " + money(targetSales) + ". " + (modeledDifference(targetSales, base.revenue) > 0 ? "المطلوب فوق مبيعاتك الحالية " + money(targetSales - base.revenue) + "." : "تبلغ المبيعات الحالية هذا الهدف أو تتجاوزه.") : target === 0 && model.fixed === 0 ? "يتحقق هدف التعادل " + (model.ratio === 0 ? "عند أي حجم مبيعات." : "عند مبيعات صفرية فقط.") : "يتطلب بلوغ هذا الهدف تحسين هامش المساهمة."}</p>}
          <details className="mt-3 text-sm muted"><summary className="cursor-pointer">طريقة الحساب</summary>
            <p>هامش المساهمة = (الإيرادات − التكاليف المتغيرة) ÷ الإيرادات. عند وجود هامش موجب، المبيعات المطلوبة = (التكاليف الثابتة + الربح المستهدف) ÷ هامش المساهمة. نضع الهدف صفرًا لحساب التعادل.</p>
          </details>
        </> : <p className="empty-chart mt-3">أدخل إيرادات موجبة وإجمالي التكاليف والجزء الثابت منها لحساب هامش المساهمة ومبيعات التعادل.</p>}
      </section>
      <section id="scenarios" className="report-panel">
        <h2>ماذا يحدث للربح إذا غيّرت السعر أو حجم المبيعات؟</h2>
        <p className="muted mt-1">غيّر كل عامل على حدة أو اختر افتراضًا جاهزًا. تحسب النسب مقارنة بالفترة الأساسية وبافتراض ثبات مزيج المنتجات.</p>
        <div className="flex flex-wrap gap-2 my-4" aria-label="افتراضات السيناريو" role="group">
          {presets.map(item => <button key={item.name} type="button" className="secondary-button px-3 py-2 text-sm"
            aria-pressed={drivers.every(({ key }) => rates[key] !== "" && read(rates[key], -100) === Number(item.rates[key]))}
            onClick={() => setRates({ ...item.rates })}>{item.name}</button>)}
        </div>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {drivers.map(({ key, label }) => <AmountField key={key} id={"scenario-" + key} label={label}
            value={rates[key]} set={value => setRates(before => ({ ...before, [key]: value }))} min={-100} />)}
        </div>
        {projected && base ? <>
          <dl className="my-4 grid grid-cols-2 gap-3 md:grid-cols-4">
            <Metric label="الإيرادات المتوقعة في السيناريو" value={money(projected.revenue)} />
            <Metric label="التكاليف المتغيرة" value={money(projected.variable)} />
            <Metric label="التكاليف الثابتة" value={money(projected.fixed)} />
            <Metric label="نتيجة السيناريو" value={money(projected.profit)} tone={tone(projected.profit)} />
          </dl>
          <h3 className="font-bold">ما الذي فسّر الفرق عن الفترة الأساسية؟</h3>
          <div className="mt-2 grid grid-cols-1 gap-x-8 sm:grid-cols-2">
            {projected.bridge.map(([label, value]) => <div className="flex items-baseline justify-between gap-2 border-b theme-border py-2" key={label}>
              <span>{label}</span><bdi className={tone(value)}>{signed(value)}</bdi>
            </div>)}
          </div>
          <p className="mt-3">إجمالي التغيّر <bdi className={"font-bold " + tone(modeledDifference(projected.profit, base.profit))}>{signed(modeledDifference(projected.profit, base.profit))}</bdi>.
            {" "}نطبّق تغيّر الحجم أولًا ثم تغيّر سعر الوحدة وتكلفتها، حتى يُحتسب أثر التداخل بين العوامل مرة واحدة.</p>
        </> : <p className="empty-chart mt-4">{model ? "أكمل نسب السيناريو بقيم صالحة لعرض أثر التغييرات." : "أكمل الإيرادات والتكاليف وتفصيل الجزء الثابت لحساب أثر كل عامل على الربح."}</p>}
      </section>
      {base && <section className="report-panel">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2>حساسية النتيجة لتغيّر الإجماليات</h2>
          <div className="period-tabs" role="group" aria-label="نسبة اختبار الحساسية">
            {[3, 5, 10].map(rate => <button type="button" key={rate} aria-pressed={rate === sensitivity} onClick={() => setSensitivity(rate)}>{percent(rate / 100)}</button>)}
          </div>
        </div>
        <p className="muted my-3 text-sm">نغيّر إجمالي الإيرادات أو إجمالي التكاليف بالنسبة المختارة مع تثبيت الإجمالي الآخر.</p>
        <table className="w-full text-start text-sm"><thead><tr>
          <th scope="col" className="py-2 text-start">الافتراض</th><th scope="col" className="text-start">نتيجة الفترة</th><th scope="col" className="text-start">الفرق عن الأساس</th>
        </tr></thead><tbody>{sensitivityRows.map(row => <tr key={row.label} className="border-t theme-border">
          <th scope="row" className="py-2 text-start font-medium">{row.label} {percent(sensitivity / 100)}</th>
          <td><bdi>{money(base.profit + row.delta)}</bdi></td><td className={tone(row.delta)}><bdi>{signed(row.delta)}</bdi></td>
        </tr>)}</tbody></table>
      </section>}
      <section id="periods" className="report-panel">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2>مقارنة نتائج الفترات</h2>
          <button data-html2canvas-ignore className="secondary-button px-4 py-2 text-sm"
            onClick={() => setPeriods(rows => [...rows, { id: rows.length + 1, name: "فترة " + money(rows.length + 1), revenue: "", costs: "" }])}>+ إضافة فترة</button>
        </div>
        <p className="muted my-3 text-sm">أدخل فترات متساوية الطول من الأقدم إلى الأحدث. تشمل المقارنة الصفوف التي أدخلت لها الإيرادات والتكاليف معًا.</p>
        <div className="space-y-3">{periods.map(row => <div className="grid gap-3 rounded-lg border theme-border p-3 sm:grid-cols-3" key={row.id}>
          <div><label htmlFor={"period-" + row.id} className="text-sm">الفترة</label>
            <input id={"period-" + row.id} className="report-input" value={row.name} onChange={e => updatePeriod(row.id, "name", e.target.value)} /></div>
          <AmountField id={"period-revenue-" + row.id} label="إيرادات الفترة" value={row.revenue} set={v => updatePeriod(row.id, "revenue", v)} />
          <AmountField id={"period-costs-" + row.id} label="تكاليف الفترة" value={row.costs} set={v => updatePeriod(row.id, "costs", v)} />
        </div>)}</div>
        {previous && latest ? <>
          <div dir="ltr" className="mt-5"><ResponsiveContainer width="100%" height={270}>
            <LineChart data={completed} margin={{ top: 12, left: 2, right: 12, bottom: 4 }}>
              <CartesianGrid stroke="var(--line)" strokeDasharray="3 5" vertical={false} />
              <XAxis dataKey="name" tick={{ fontSize: 12 }} minTickGap={24} />
              <YAxis tickFormatter={chartTick} width={66} tick={{ fontSize: 11 }} />
              <Tooltip formatter={value => money(Number(value))} /><Legend /><ReferenceLine y={0} stroke="var(--muted)" />
              <Line type="linear" dataKey="revenue" name="الإيرادات" stroke={series.revenue} strokeWidth={2} strokeDasharray="7 3" isAnimationActive={false} />
              <Line type="linear" dataKey="costs" name="التكاليف" stroke={series.costs} strokeWidth={2} strokeDasharray="2 3" isAnimationActive={false} />
              <Line type="linear" dataKey="profit" name="نتيجة الفترة" stroke={series.profit} strokeWidth={3} isAnimationActive={false} />
            </LineChart>
          </ResponsiveContainer></div>
          <h3 className="font-bold mt-3">من {previous.name} إلى {latest.name}</h3>
          <dl className="mt-3 grid grid-cols-2 gap-2 md:grid-cols-4">
            <Metric label="تغيّر الإيرادات" value={signed(difference(latest.revenue, previous.revenue))} />
            <Metric label="تغيّر التكاليف" value={signed(difference(latest.costs, previous.costs))} />
            <Metric label="تغيّر نتيجة الفترة" value={signed(difference(latest.profit, previous.profit))} tone={tone(difference(latest.profit, previous.profit))} />
            <Metric label="تغيّر الهامش بالنقاط المئوية" value={previous.revenue > 0 && latest.revenue > 0
              ? signed(100 * modeledDifference(latest.profit / latest.revenue, previous.profit / previous.revenue)) : "غير معرّف"} />
          </dl>
          <p className="mt-3">انتقلت نتيجة الفترة من <bdi>{money(previous.profit)}</bdi> إلى <bdi>{money(latest.profit)}</bdi>. يساوي الفرق تغيّر الإيرادات مطروحًا منه تغيّر التكاليف.</p>
        </> : <p className="empty-chart mt-4">أكمل فترتين على الأقل لعرض المقارنة بينهما وفصل أثر الإيرادات عن أثر التكاليف.</p>}
      </section>
      <section id="products" className="report-panel">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2>مساهمة المنتجات في الإيرادات</h2>
          <button data-html2canvas-ignore className="secondary-button px-4 py-2 text-sm"
            onClick={() => setProducts(rows => [...rows, { id: rows.length + 1, name: "", share: "" }])}>+ إضافة منتج</button>
        </div>
        <p className="muted my-3 text-sm">أدخل حصة كل منتج من إيرادات الفترة. تعرض النتائج قيمة مبيعاته على أساس النسبة التي حددتها.</p>
        <div className="space-y-3">{products.map(row => <div key={row.id} className="grid grid-cols-2 gap-3">
          <div><label htmlFor={"product-" + row.id} className="text-sm">اسم المنتج</label>
            <input id={"product-" + row.id} className="report-input" value={row.name} placeholder={"منتج " + money(row.id)}
              onChange={e => updateProduct(row.id, "name", e.target.value)} /></div>
          <AmountField id={"share-" + row.id} label="حصة الإيرادات ٪" value={row.share} set={v => updateProduct(row.id, "share", v)} max={100} />
        </div>)}</div>
        {invalidShares ? <p role="status" className="caution mt-3">تحقق من نسب المنتجات. يجب أن تقع كل حصة بين ٠ و١٠٠٪ وأن يبقى المجموع ضمن ١٠٠٪.</p>
          : shares.length > 0 && revenue !== null && revenue > 0 ? <>
            <p className="mt-3">الحصص المدخلة {percent(allocated / 100)}، والمتبقي دون توزيع {percent(Math.max(0, 1 - allocated / 100))}.</p>
            {leading && <p>من المنتجات المدخلة، تبلغ أعلى حصة {percent(leading.share / 100)}. تعادل هذه الحصة مبيعات بقيمة {money(revenue * leading.share / 100)}.</p>}
            <div dir="ltr" className="mt-3"><ResponsiveContainer width="100%" height={220}>
              <BarChart data={shares.map(item => ({ name: item.name, sales: revenue * item.share / 100 }))}>
                <CartesianGrid stroke="var(--line)" strokeDasharray="3 5" vertical={false} />
                <XAxis dataKey="name" minTickGap={25} tick={{ fontSize: 12 }} />
                <YAxis width={66} tickFormatter={chartTick} tick={{ fontSize: 11 }} />
                <Tooltip formatter={value => money(Number(value))} />
                <Bar dataKey="sales" name="مبيعات المنتج" fill={series.revenue} radius={[5, 5, 0, 0]} isAnimationActive={false}>
                  {shares.map((_, i) => <Cell key={i} fill={[series.revenue, "var(--series-violet)", "var(--series-gold)"][i % 3]} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer></div>
          </> : <p className="empty-chart mt-4">أدخل إيرادات موجبة وحصة منتج واحد على الأقل لعرض التوزيع.</p>}
      </section>
      <NotesBox sectionTitle="ملاحظاتك حول هذا التقرير التحليلي" />
    </div>
  </main>;
}
