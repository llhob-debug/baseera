import Link from "next/link";

const reports = [
  { href: "/basic", title: "القراءة الأساسية", text: "أدخل الإيرادات والتكاليف لتعرف صافي الربح وهامشه خلال فترة واحدة." },
  { href: "/intermediate", title: "القراءة الموسّعة", text: "راجع التدفق المالي وشاهد كيف تتوزّع إيراداتك بين المنتجات." },
  { href: "/data", title: "التقرير المتقدم", text: "قارن الفترات واختبر أثر تغيّر الإيرادات والتكاليف، ثم صدّر تقريرك بصيغة PDF." },
];

export default function HomePage() {
  return <main id="main-content" className="home-page">
    <section className="home-hero">
      <div className="home-intro">
        <h1>افهم أرقام نشاطك<br />وتابع سوق العملات.</h1>
        <p>تساعدك بصيرة على قراءة أرباحك وتكاليفك، واستكشاف حركة العملات المشفّرة من خلال رسوم وملخصات بالعربية.</p>
        <a className="home-primary" href="#reports">اختر تقريرًا ماليًا</a>
      </div>
      <section className="market-start" aria-labelledby="market-heading">
        <h2 id="market-heading">تحليل العملات المشفّرة</h2>
        <form action="/crypto" method="get">
          <label htmlFor="market-query">ابحث بالاسم أو الرمز أو عنوان العقد</label>
          <div className="market-row">
            <input type="search" id="market-query" name="q" dir="auto" maxLength={200} required placeholder="مثل BTC أو سولانا" />
            <button>بحث</button>
          </div>
        </form>
        <div className="market-shortcuts" aria-label="بحث سريع">
          <Link href="/crypto?q=bitcoin">بيتكوين</Link>
          <Link href="/crypto?q=ethereum">إيثريوم</Link>
          <Link href="/crypto?q=solana">سولانا</Link>
        </div>
      </section>
    </section>
    <section id="reports" className="home-reports">
      <h2>تقارير الأداء المالي</h2>
      <div className="report-options">{reports.map(({ href, title, text }) =>
        <Link key={href} href={href}><h3>{title}</h3><p>{text}</p></Link>
      )}</div>
    </section>
    <footer className="home-footer">قراءات بصيرة لأغراض توضيحية وتعليمية. بيانات سوق العملات من CoinGecko.</footer>
  </main>;
}
