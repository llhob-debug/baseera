"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";

const links = [
  ["/basic", "التحليل الأساسي"],
  ["/intermediate", "الموسّع"],
  ["/data", "المتقدم"],
  ["/crypto", "العملات المشفّرة"],
];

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
    </div>
  </header>;
}
