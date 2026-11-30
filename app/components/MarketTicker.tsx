"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { dollar, marketDate, signedChange, tickerCoins, tickerSeconds, type Quote } from "@/lib/market";

const quoteKey = "baseera:ticker:usd:v1";

function savedQuotes(): Quote[] {
  try {
    const saved: Quote[] = JSON.parse(localStorage.getItem(quoteKey) ?? "[]");
    if (!Array.isArray(saved)) return [];
    const valid: Quote[] = [];
    const cutoff = Date.now() - 86400000;
    for (const coin of tickerCoins) {
      const row = saved.find((item) => item && item.id === coin.id);
      if (row && Number.isFinite(row.price) && row.price > 0 && Number.isFinite(row.updatedAt) && row.updatedAt >= cutoff && row.updatedAt <= Date.now()) {
        valid.push({ ...coin, price: row.price, updatedAt: row.updatedAt,
          change24h: Number.isFinite(row.change24h) ? row.change24h : null });
      }
    }
    return valid;
  } catch { return []; }
}

export default function MarketTicker() {
  const [quotes, setQuotes] = useState<Quote[]>([]);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    let running = false;
    async function refresh() {
      if (running || document.hidden) return;
      running = true;
      try {
        const res = await fetch("/api/crypto?view=ticker", { signal: controller.signal });
        if (!res.ok) throw new Error();
        const data: { quotes: Quote[] } = await res.json();
        if (!data.quotes?.length) throw new Error();
        if (!controller.signal.aborted) {
          setQuotes(data.quotes);
          try { localStorage.setItem(quoteKey, JSON.stringify(data.quotes)); } catch { /* Prices remain available in this tab. */ }
          setFailed(false);
        }
      } catch {
        if (!controller.signal.aborted) {
          const saved = savedQuotes();
          setQuotes((current) => current.length ? current : saved);
          setFailed(true);
        }
      } finally {
        running = false;
      }
    }
    void refresh();
    const timer = window.setInterval(refresh, tickerSeconds * 1000);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      controller.abort();
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [attempt]);

  const updated = quotes.length ? Math.min(...quotes.map((q) => q.updatedAt)) : 0;
  const retry = () => setAttempt((n) => n + 1);
  function group(copy: boolean) {
    return <div className={"ticker-group" + (copy ? " ticker-copy" : "")} aria-hidden={copy || undefined}>
      {quotes.map((q) => <Link key={q.id} href={"/crypto?coin=" + q.id} prefetch={false} tabIndex={copy ? -1 : undefined} className="tick" dir="rtl"
        aria-label={q.name + " " + q.symbol + "، " + dollar(q.price) + (q.change24h === null ? "" : "، تغيّر ٢٤ ساعة " + signedChange(q.change24h / 100))}>
        <span className="tick-name">{q.name} <bdi>{q.symbol}</bdi></span>
        <bdi dir="ltr" className="tick-price">{dollar(q.price)}</bdi>
        <bdi dir="ltr" className={"tick-change " + (q.change24h === null ? "muted" : q.change24h < 0 ? "loss" : q.change24h > 0 ? "gain" : "muted")}>
          {q.change24h === null ? "—" : signedChange(q.change24h / 100)}
        </bdi>
      </Link>)}
    </div>;
  }
  return <section className="market-ticker print:hidden" aria-label="شريط أسعار العملات المشفّرة بالدولار">
    <div className="ticker-inner">
      <div className="ticker-caption">
        <strong>أسعار العملات</strong>
        <span>تغيّر ٢٤ ساعة</span>
      </div>
      {quotes.length ? <div className={"ticker-window" + (quotes.length < 5 ? " static" : paused ? " paused" : "")} dir="rtl">
        <div className="ticker-run">{group(false)}{group(true)}</div>
      </div> : <p className="ticker-status" role="status">{failed ? "تعذّر تحميل الأسعار." : "جارٍ جلب الأسعار…"}
        {failed && <button type="button" className="text-link" onClick={retry}>إعادة المحاولة</button>}</p>}
      {quotes.length >= 5 && <button type="button" className="ticker-control" aria-pressed={paused} onClick={() => setPaused(!paused)}>
        <span aria-hidden="true" className={paused ? "play-icon" : "pause-icon"} />
        <span className="sr-only">{paused ? "تشغيل حركة شريط الأسعار" : "إيقاف حركة شريط الأسعار"}</span>
      </button>}
    </div>
    {updated > 0 && <div className="ticker-source">
      <a href="https://www.coingecko.com/">CoinGecko</a><span aria-hidden="true">·</span>
      <span>كل ١٠ دقائق</span><span aria-hidden="true">·</span>
      <span>آخر تحديث متاح <time dateTime={new Date(updated).toISOString()}>{marketDate.format(updated)}</time> بتوقيت الرياض</span>
      {quotes.length < tickerCoins.length && <span>بعض الأسعار غير متاحة</span>}
      {failed && <span role="status">تعذّر التحديث. تُعرض آخر أسعار متاحة. <button className="text-link" onClick={retry}>إعادة المحاولة</button></span>}
    </div>}
  </section>;
}
