import "./globals.css";
import SiteNav from "./components/SiteNav";
import MarketTicker from "./components/MarketTicker";
import type { Metadata } from "next";
import Script from "next/script";
import Link from "next/link";

export const metadata: Metadata = {
  title: "بصيرة | تحليل الأداء المالي والعملات المشفّرة",
  description:
    "احسب هامش ربحك، وقارن نتائج فترتين، واختبر نقطة التعادل وسيناريوهات التسعير والتكلفة، أو استكشف حركة العملات المشفّرة بالعربية.",
  keywords: [
    "تحليل مالي",
    "قراءات تحليلية",
    "أداء تجاري",
    "منصة تحليل",
    "تحليل أرباح",
    "بصيرة",
  ],
  robots: {
    index: true,
    follow: true,
  },
};

// Apply the saved preference before the first paint, including full page loads.
const themeScript = `(() => {
  const root = document.documentElement;
  const system = window.matchMedia("(prefers-color-scheme: dark)");
  function apply() {
    let choice;
    try { choice = localStorage.getItem("theme"); } catch {}
    root.dataset.theme = choice === "light" || choice === "dark" ? choice : system.matches ? "dark" : "light";
  }
  apply();
  system.addEventListener("change", apply);
  window.addEventListener("storage", (event) => { if (event.key === "theme" || event.key === null) apply(); });
})();`;

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ar" dir="rtl" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        {/* Google Analytics */}
        <Script
          src="https://www.googletagmanager.com/gtag/js?id=G-FHF6KBBFM9"
          strategy="afterInteractive"
        />
        <Script id="ga4" strategy="afterInteractive">
          {`
            window.dataLayer = window.dataLayer || [];
            function gtag(){dataLayer.push(arguments);}
            gtag('js', new Date());
            gtag('config', 'G-FHF6KBBFM9');
          `}
        </Script>
      </head>
      <body>
        <SiteNav />
        <MarketTicker />
        {children}
        <footer className="site-footer"><div className="site-foot-inner">
          <div><Link href="/" className="foot-brand">بصيرة</Link><p>قراءات مالية لأغراض توضيحية وتعليمية.</p></div>
          <nav aria-label="روابط التذييل">
            <Link href="/basic">حساب الربح</Link>
            <Link href="/intermediate">مقارنة الفترات</Link>
            <Link href="/data">التقرير المتقدم</Link>
            <Link href="/crypto">سوق العملات</Link>
          </nav>
        </div></footer>
      </body>
    </html>
  );
}
