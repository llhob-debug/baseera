"use client";

import Link from "next/link";
import { useState } from "react";
import { financialNumber } from "@/lib/financial-number";
import { tickerCoins } from "@/lib/market";
import styles from "./home.module.css";

const reports = [
  { href: "/basic", label: "القراءة الأساسية", title: "كم أربح من كل ١٠٠؟", text: "احسب هامش الربح وسقف الإنفاق المناسب لهدفك.", icon: "profit", tone: styles.basic },
  { href: "/intermediate", label: "مقارنة الفترات", title: "لماذا تغيّر الربح؟", text: "افصل أثر المبيعات عن أثر التكاليف بين فترتين.", icon: "compare", tone: styles.compare },
  { href: "/data", label: "التقرير المتقدم", title: "ماذا لو غيّرت السعر أو حجم البيع؟", text: "اختبر السيناريوهات واحسب المبيعات اللازمة للتعادل.", icon: "scenario", tone: styles.advanced },
] as const;

const paths = {
  profit: "M4 19h16 M7 15v-4 M12 15V7 M17 15V4",
  compare: "M3 8h15l-3-3 M21 16H6l3 3",
  scenario: "M4 17h4l5-10h7 M10 13l4 5h6 M17 4l3 3-3 3",
  currency: "M13 4a6 6 0 1 1 0 12 6 6 0 0 1 0-12z M7 9a6 6 0 1 0 7 9",
  arrow: "M19 12H5 M11 6l-6 6 6 6",
  adjust: "M4 7h7 M15 7h5 M4 17h3 M11 17h9 M11 4v6 M7 14v6",
  search: "M16.5 16.5 21 21 M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0",
};

function Icon({ kind }: { kind: keyof typeof paths }) {
  return <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={paths[kind]} /></svg>;
}

const number = new Intl.NumberFormat("ar-SA", { maximumFractionDigits: 2 });
const tiny = new Intl.NumberFormat("ar-SA", { maximumSignificantDigits: 2 });
const format = (n: number) => n !== 0 && Math.abs(n) < 0.01 ? tiny.format(n) : number.format(n);

function ProfitExample() {
  const [salesText, setSales] = useState("١٢٬٠٠٠");
  const [costText, setCost] = useState("٩٬٠٠٠");
  const [editing, setEditing] = useState(false);
  const sales = financialNumber(salesText);
  const costs = financialNumber(costText);
  const ready = sales !== null && costs !== null;
  const net = ready ? sales - costs : 0;
  const max = ready ? Math.max(sales, 0) : 0;
  const min = Math.min(0, net);
  const range = max - min || 1;
  const baseline = 100 * (-min / range);
  const columns = [
    { label: "الإيرادات", from: 0, to: sales ?? 0, value: sales, color: styles.barRevenue },
    { label: "التكاليف", from: net, to: sales ?? 0, value: costs, color: styles.barCosts },
    { label: net < 0 ? "الخسارة" : "الربح", from: 0, to: net, value: ready ? Math.abs(net) : null, color: net < 0 ? styles.barLoss : styles.barProfit },
  ];
  const ratio = ready && sales > 0 ? net / sales * 100 : null;
  return <section className={styles.example} aria-labelledby="example-title">
    <div className={styles.exampleHead}>
      <h2 id="example-title">مثال تفاعلي لحساب الربح</h2>
      <button type="button" aria-expanded={editing} aria-controls="example-fields" className={styles.adjust} onClick={() => setEditing(!editing)}><Icon kind="adjust" />{editing ? "إغلاق التعديل" : "عدّل الأرقام"}</button>
    </div>
    <div id="example-fields" hidden={!editing}>
      <div className={styles.fields}>
        <label htmlFor="example-sales">الإيرادات<input id="example-sales" inputMode="decimal" dir="auto" maxLength={30} value={salesText} aria-invalid={sales === null} onChange={e => setSales(e.target.value)} /></label>
        <label htmlFor="example-costs">التكاليف<input id="example-costs" inputMode="decimal" dir="auto" maxLength={30} value={costText} aria-invalid={costs === null} onChange={e => setCost(e.target.value)} /></label>
      </div>
    </div>
    {ready ? <>
      <div className={styles.result} aria-live="polite">
        <div><span>{net < 0 ? "خسارة الفترة" : "ربح الفترة"}</span><strong><bdi>{format(Math.abs(net))}</bdi></strong></div>
        <div className={styles.margin}><span>هامش الربح</span><bdi>{ratio !== null && Number.isFinite(ratio) ? format(ratio) + "٪" : "غير معرّف"}</bdi></div>
      </div>
      <div className={styles.plot} aria-hidden="true">
        {[0, 50, 100].map(y => <i key={y} className={styles.guide} style={{ bottom: y + "%" }} />)}
        {baseline > 0 && <i className={styles.zero} style={{ bottom: baseline + "%" }} />}
        {columns.map(c => <div key={c.label} className={styles.barTrack}>
          <div className={c.color} style={{ bottom: ((Math.min(c.from, c.to) - min) / range * 100) + "%", height: (Math.abs(c.to - c.from) / range * 100) + "%" }} />
        </div>)}
      </div>
      <dl className={styles.legend}>{columns.map(c => <div key={c.label}><dt><i className={c.color} />{c.label}</dt><dd><bdi>{format(c.value ?? 0)}</bdi></dd></div>)}</dl>
    </> : <p className={styles.invalid} role="status">أدخل مبلغًا صالحًا لكل من الإيرادات والتكاليف لعرض النتيجة.</p>}
  </section>;
}

export default function HomePage() {
  return <main id="main-content" className={styles.home}>
    <div className={styles.wrap}>
      <section className={styles.hero} aria-labelledby="home-title">
        <div className={styles.intro}>
          <h1 id="home-title">افهم ربحك.<br /><span>واختبر قراراتك.</span></h1>
          <p>من قراءة سريعة لإيراداتك وتكاليفك إلى اختبار أثر السعر وحجم البيع. اختر التحليل الذي يجيب عن سؤالك.</p>
          <div className={styles.actions}><a className={styles.primary} href="#reports">اختر تقريرًا ماليًا <Icon kind="arrow" /></a><a className={styles.secondary} href="#market-heading">استكشف العملات</a></div>
        </div>
        <ProfitExample />
      </section>
      <div className={styles.directory}>
        <section id="reports" aria-labelledby="reports-title">
          <h2 id="reports-title" className={styles.sectionTitle}>تقارير الأداء المالي</h2>
          <div className={styles.rows}>{reports.map(r => <Link key={r.href} href={r.href} className={styles.report}>
            <span className={styles.tile + " " + r.tone}><Icon kind={r.icon} /></span>
            <div className={styles.reportCopy}><span className={styles.level}>{r.label}</span><h3>{r.title}</h3><p>{r.text}</p></div>
            <span className={styles.open}><Icon kind="arrow" /></span>
          </Link>)}</div>
        </section>
        <section className={styles.market} aria-labelledby="market-heading">
          <span className={styles.coinIcon}><Icon kind="currency" /></span>
          <h2 id="market-heading" className={styles.sectionTitle}>تحليل العملات المشفّرة</h2>
          <form action="/crypto" method="get">
            <label htmlFor="market-query">ابحث بالاسم أو الرمز أو عنوان العقد</label>
            <div className={styles.search}><input id="market-query" name="q" dir="auto" required type="search" maxLength={200} placeholder="مثل BTC أو سولانا" /><button type="submit" aria-label="بحث عن عملة"><Icon kind="search" /></button></div>
          </form>
          <div className={styles.shortcuts} aria-label="عملات شائعة">{tickerCoins.slice(0, 3).map(coin => <Link key={coin.id} href={"/crypto?coin=" + coin.id}>{coin.name} <bdi>{coin.symbol}</bdi></Link>)}</div>
        </section>
      </div>
    </div>
  </main>;
}
