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
        <span className="brand-emblem" aria-hidden="true">
          <Image src="/brand/logo.png" alt="" width={400} height={267} sizes="230px" priority />
        </span>
        <span className="brand-name" aria-hidden="true">بصيرة</span>
      </Link>
      <nav aria-label="أقسام بصيرة">{links.map(([href, label]) =>
        <Link key={href} href={href} aria-current={path === href ? "page" : undefined}>{label}</Link>
      )}</nav>
      <button type="button" className="theme-switch" onClick={toggleTheme}>
        <span className="to-dark"><i className="moon-icon" aria-hidden="true" /> الوضع الليلي</span>
        <span className="to-light"><i className="sun-icon" aria-hidden="true" /> الوضع النهاري</span>
      </button>
    </div>
  </header>;
}
