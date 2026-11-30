import Link from "next/link";
import { tickerCoins } from "@/lib/market";

const reports = [
  { href: "/basic", title: "كم أربح من كل ١٠٠؟", text: "القراءة الأساسية تحوّل إيراداتك وتكاليفك إلى هامش مفهوم، وتحسب سقف الإنفاق لهامش تختاره.", action: "ابدأ بالقراءة الأساسية" },
  { href: "/intermediate", title: "لماذا تغيّر الربح؟", text: "قارن فترتين متساويتين لتعرف مقدار التغيّر الناتج عن المبيعات والمقدار الناتج عن التكاليف.", action: "قارن أداء فترتين" },
  { href: "/data", title: "ماذا لو غيّرت السعر أو حجم البيع؟", text: "افصل التكاليف الثابتة والمتغيرة، واحسب نقطة التعادل ثم اختبر أثر قرارات التسعير والتكلفة.", action: "افتح التقرير المتقدم" },
];

export default function HomePage() {
  return <main id="main-content" className="home-page">
    <section className="home-hero"><div className="hero-inner">
      <div className="home-intro">
        <h1>افهم أرقام نشاطك.<br /><span>وتابع سوق العملات.</span></h1>
        <p>ابدأ بإيراداتك وتكاليفك، أو ابحث عن عملة لتقرأ حركة سعرها عبر اليوم والأسبوع والشهر.</p>
        <a className="hero-cta" href="#reports">اختر تقريرًا ماليًا <span aria-hidden="true">↓</span></a>
      </div>
      <section className="market-start" aria-labelledby="market-heading">
        <div className="market-heading"><span className="market-icon" aria-hidden="true">↗</span><h2 id="market-heading">تحليل العملات المشفّرة</h2></div>
        <form action="/crypto" method="get">
          <label htmlFor="market-query">ابحث بالاسم أو الرمز أو عنوان العقد</label>
          <div className="market-row">
            <input type="search" id="market-query" name="q" dir="auto" maxLength={200} required placeholder="مثل BTC أو سولانا" />
            <button className="primary-button">بحث</button>
          </div>
        </form>
        <div className="market-shortcuts" aria-label="عملات شائعة">{tickerCoins.slice(0, 3).map((coin) =>
          <Link href={"/crypto?coin=" + coin.id} key={coin.id}>{coin.name} <bdi>{coin.symbol}</bdi></Link>
        )}</div>
      </section>
    </div></section>
    <section id="reports" className="home-reports">
      <h2>تقارير الأداء المالي</h2>
      <div className="report-options">{reports.map(({ href, title, text, action }) =>
        <Link key={href} href={href}><h3>{title}</h3><p>{text}</p><span className="report-action">{action} <span aria-hidden="true">←</span></span></Link>
      )}</div>
    </section>
  </main>;
}
