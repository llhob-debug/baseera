"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";

const links = [
  ["/", "الرئيسية"], ["/basic", "الأساسي"], ["/intermediate", "الموسّع"],
  ["/data", "المتقدم"], ["/crypto", "العملات المشفّرة"],
];

function toggleTheme() {
  const root = document.documentElement;
  const theme = root.dataset.theme === "dark" ? "light" : "dark";
  root.dataset.theme = theme;
  try { localStorage.setItem("theme", theme); } catch { /* The choice applies for this visit. */ }
}

export default function SiteNav() {
  const path = usePathname();
  return <header className="site-nav print:hidden">
    <a href="#main-content" className="skip-link">انتقل إلى المحتوى</a>
    <div className="nav-inner">
      <Link className="brand-home" href="/" aria-label="بصيرة، الرئيسية">
        <Image src="/brand/logo.png" alt="" width={130} height={87} priority />
      </Link>
      <nav aria-label="أقسام بصيرة">{links.map(([href, label]) =>
        <Link key={href} href={href} aria-current={path === href ? "page" : undefined}>{label}</Link>
      )}</nav>
      <button type="button" className="theme-switch" onClick={toggleTheme}>
        <span className="to-dark"><span aria-hidden="true">☾</span> الوضع الليلي</span>
        <span className="to-light"><span aria-hidden="true">☀</span> الوضع النهاري</span>
      </button>
    </div>
  </header>;
}
