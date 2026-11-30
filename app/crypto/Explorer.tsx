"use client";

import Link from "next/link";
import { useEffect, useId, useState } from "react";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { dollar, marketDate, signedChange, type MarketCoin } from "@/lib/market";

import styles from "./market.module.css";

type Coin = MarketCoin & { networks?: string[] };
type Results = { matches: Coin[]; total: number };
type Point = [number, number];
type Chart = { prices: Point[]; volume: Point | null };
const periods = [{ days: 1, label: "يومي" }, { days: 7, label: "أسبوعي" }, { days: 30, label: "شهري" }];
const clock = new Intl.DateTimeFormat("ar-SA", { timeZone: "Asia/Riyadh", hour: "2-digit", minute: "2-digit" });
const day = new Intl.DateTimeFormat("ar-SA-u-ca-gregory", { timeZone: "Asia/Riyadh", month: "short", day: "numeric" });
const chartPrice = new Intl.NumberFormat("en-US", { maximumSignificantDigits: 5 });
const integers = new Intl.NumberFormat("ar-SA");

function useMarketData<T>(url: string) {
  const [state, setState] = useState<{ data?: T; error?: string }>({});
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const response = await fetch(url, { signal: controller.signal });
        const payload = await response.json();
        if (!response.ok) throw new Error(payload.error || "تعذّر تحميل البيانات.");
        if (!controller.signal.aborted) setState({ data: payload });
      } catch (error) {
        if (!controller.signal.aborted) setState({ error: error instanceof Error ? error.message : "تعذّر الاتصال." });
      }
    }
    void load();
    return () => controller.abort();
  }, [url, attempt]);
  return { ...state, retry: () => { setState({}); setAttempt((n) => n + 1); } };
}

function Status({ error, retry }: { error?: string; retry: () => void }) {
  return <p role="status" className="market-status">{error || "جارٍ تحميل البيانات…"}
    {error && <button onClick={retry} className="text-link">إعادة المحاولة</button>}</p>;
}

function SearchResults({ query, select }: { query: string; select: (coin: Coin) => void }) {
  const { data, error, retry } = useMarketData<Results>("/api/crypto?q=" + encodeURIComponent(query));
  if (!data) return <Status error={error} retry={retry} />;
  if (!data.total) return <p role="status" className="market-status">لم نجد عملة مطابقة. جرّب الرمز أو عنوان العقد الكامل.</p>;
  return <div className={"search-results " + styles.results}>
    <p role="status">{data.total > data.matches.length ? "تظهر أول " + integers.format(data.matches.length) + " نتيجة. اكتب اسمًا أدق أو عنوان العقد." : "نتائج مطابقة: " + integers.format(data.total)}</p>
    <ul aria-label="نتائج البحث">{data.matches.map((coin) => <li key={coin.id}>
      <Link prefetch={false} href={"/crypto?coin=" + encodeURIComponent(coin.id)} scroll={false} onClick={() => select(coin)}>
        <strong><bdi>{coin.name}</bdi> <bdi className="symbol">{coin.symbol.toUpperCase()}</bdi></strong>
        <bdi className="coin-id">{coin.id}</bdi>
        {!!coin.networks?.length && <span>الشبكة <bdi>{coin.networks.join(" / ")}</bdi></span>}
      </Link>
    </li>)}</ul>
  </div>;
}

function CoinTitle({ coin }: { coin: Coin }) {
  return <h2 className={styles.coinTitle}><bdi>{coin.name}</bdi>
    {coin.symbol && <span className={styles.pair} dir="ltr">{coin.symbol.toUpperCase()} <span>/ USD</span></span>}
  </h2>;
}

function DirectoryTitle({ id }: { id: string }) {
  const { data } = useMarketData<Results>("/api/crypto?q=" + encodeURIComponent(id));
  const coin = data?.matches.find((item) => item.id === id);
  return <CoinTitle coin={coin ?? { id, name: id, symbol: "" }} />;
}

const declinePercent = new Intl.NumberFormat("ar-SA", { style: "percent", maximumSignificantDigits: 4 });

function measureDrawdown(prices: Point[]) {
  let peak = prices[0];
  let deepest: { fraction: number; peak: Point; trough: Point } | null = null;
  for (let i = 1; i < prices.length; i++) {
    const sample = prices[i];
    if (peak[1] > 0) {
      const fraction = Math.max(0, (peak[1] - sample[1]) / peak[1]);
      if (!deepest || fraction > deepest.fraction) deepest = { fraction, peak, trough: sample };
    }
    if (sample[1] >= peak[1]) peak = sample;
  }
  return deepest;
}

function downloadPrices(id: string, days: number, prices: Point[]) {
  const csv = ["timestamp_utc,price_usd", ...prices.map(([time, value]) => new Date(time).toISOString() + "," + value)].join("\r\n");
  const url = URL.createObjectURL(new Blob([csv, "\r\n"], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  const coin = id.replace(/[^A-Za-z0-9_-]+/g, "-").slice(0, 100) || "coin";
  link.href = url;
  link.download = "baseera-" + coin + "-" + days + "d-" + new Date(prices[prices.length - 1][0]).toISOString().slice(0, 10) + ".csv";
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function PriceRiskDetails({ prices, id, days }: { prices: Point[]; id: string; days: number }) {
  const drawdown = measureDrawdown(prices);
  const peakPrice = Math.max(...prices.map(([, value]) => value));
  const last = prices[prices.length - 1][1];
  const gap = prices.length > 1 && peakPrice > 0 ? (peakPrice - last) / peakPrice : null;
  const decline = drawdown && drawdown.fraction > 0 ? drawdown : null;
  const recovery = decline && prices.find(([time, value]) => time > decline.trough[0] && value >= decline.peak[1]);

  return <details id="price-risk" className={styles.risk}>
    <summary>تحليل متقدم للسعر وتنزيل البيانات</summary>
    <p className="muted text-sm">أقصى تراجع هو أكبر هبوط نسبي من قمة إلى قاع جاء بعدها، محسوبًا من القراءات المتاحة داخل الفترة.</p>
    <dl className={"price-metrics " + styles.riskMetrics}>
      <div><dt>أقصى تراجع مرصود</dt><dd className={decline ? "loss" : undefined}><bdi>{drawdown ? declinePercent.format(drawdown.fraction) : "غير متاح"}</bdi></dd></div>
      <div><dt>بُعد آخر سعر عن أعلى سعر في الفترة</dt><dd><bdi>{gap === null ? "غير متاح" : declinePercent.format(gap)}</bdi></dd></div>
      <div><dt>عدد القراءات السعرية</dt><dd>{integers.format(prices.length)}</dd></div>
    </dl>
    {decline ? <div className="period-reading">
      <h3>مسار أكبر هبوط</h3>
      <p>بلغ السعر <bdi>{dollar(decline.peak[1])}</bdi> في {marketDate.format(decline.peak[0])}، ثم انخفض إلى <bdi>{dollar(decline.trough[1])}</bdi> في {marketDate.format(decline.trough[0])} بتوقيت الرياض.</p>
      <p>{recovery ? "عاد السعر إلى مستوى تلك القمة لأول مرة بعد القاع في " + marketDate.format(recovery[0]) + " بتوقيت الرياض." : "لم يُرصد تعافٍ إلى مستوى تلك القمة قبل نهاية الفترة."}</p>
    </div> : <p className="chart-caption">{drawdown ? "لم يظهر هبوط بين قمة وقراءة لاحقة خلال هذه الفترة." : "يتطلب حساب التراجع سعرًا موجبًا تتبعه قراءة في وقت لاحق."}</p>}
    <div className="mt-4 flex flex-wrap items-center gap-3">
      <button type="button" className="secondary-button px-4 py-2 text-sm font-bold" onClick={() => downloadPrices(id, days, prices)}>تنزيل الأسعار بصيغة CSV</button>
      <span className="muted text-sm">يتضمن الملف توقيت كل قراءة وفق UTC والسعر بالدولار.</span>
    </div>
  </details>;
}

function PriceHistory({ id, days }: { id: string; days: number }) {
  const { data, error, retry } = useMarketData<Chart>("/api/crypto?id=" + encodeURIComponent(id) + "&days=" + days);
  const gradientId = useId().replace(/:/g, "");
  if (!data) return <Status error={error} retry={retry} />;
  if (!data.prices.length) return <p role="status" className="market-status">لا تتوفر أسعار لهذه الفترة.</p>;
  const prices = Array.from(new Map(data.prices)).sort(([a], [b]) => a - b);
  const first = prices[0];
  const last = prices[prices.length - 1];
  const values = prices.map((p) => p[1]);
  const change = first[1] > 0 && last[0] > first[0] ? (last[1] - first[1]) / first[1] : null;
  const short = last[0] - first[0] < days * 86400000 * 0.9;
  const low = Math.min(...values);
  const high = Math.max(...values);
  const position = high > low ? 100 * (last[1] - low) / (high - low) : null;
  const metrics = [
    ["أدنى سعر في الفترة", dollar(low)],
    ["أعلى سعر في الفترة", dollar(high)],
    ["حجم التداول في آخر ٢٤ ساعة", data.volume ? dollar(data.volume[1]) : "غير متاح"],
  ];
  return <>
    <div className={styles.board}>
      <div className={styles.chartSide}>
        <dl className={"price-lead " + styles.quote}>
          <div><dt>آخر سعر بالدولار</dt><dd className={"main-price " + styles.lastPrice}><bdi>{dollar(last[1])}</bdi></dd></div>
          <div className={styles.change}><dt>تغيّر الفترة المتاحة</dt><dd className={change === null || change === 0 ? "muted" : change > 0 ? "gain" : "loss"}>
            <bdi>{change === null ? "غير متاح" : signedChange(change)}</bdi>
          </dd></div>
        </dl>
        {last[0] > first[0] && <div dir="ltr" role="group" aria-label="الرسم التاريخي للسعر بالدولار" className={"price-chart " + styles.plot}>
          <ResponsiveContainer width="100%" height="100%" minWidth={0}>
            <AreaChart data={prices.map(([time, value]) => ({ time, value }))} margin={{ top: 10, right: 10, bottom: 4, left: 0 }}>
              <defs><linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--market-chart)" stopOpacity={0.23} />
                <stop offset="100%" stopColor="var(--market-chart)" stopOpacity={0.015} />
              </linearGradient></defs>
              <CartesianGrid vertical={false} stroke="var(--line)" strokeDasharray="3 5" />
              <XAxis dataKey="time" type="number" scale="time" domain={["dataMin", "dataMax"]} minTickGap={38}
                tickLine={false} axisLine={false} tickMargin={10} tick={{ fill: "var(--muted)", fontSize: 11 }}
                tickFormatter={(t) => (days === 1 ? clock : day).format(t)} />
              <YAxis width={68} domain={["auto", "auto"]} tickLine={false} axisLine={false}
                tick={{ fill: "var(--muted)", fontSize: 11 }} tickFormatter={(n) => chartPrice.format(n)} />
              <Tooltip labelFormatter={(t) => marketDate.format(Number(t))} formatter={(n) => [dollar(Number(n)), "السعر"]}
                contentStyle={{ direction: "rtl" }} cursor={{ stroke: "var(--muted)", strokeDasharray: "4 4" }} />
              <Area type="linear" dataKey="value" stroke="var(--market-chart)" fill={"url(#" + gradientId + ")"}
                strokeWidth={2.4} activeDot={{ r: 4 }} isAnimationActive={false} />
            </AreaChart>
          </ResponsiveContainer>
        </div>}
        <p className={styles.caption}>القراءات من {marketDate.format(first[0])} إلى {marketDate.format(last[0])} بتوقيت الرياض.
          {short && " السجل المتاح أقصر من الفترة المختارة."}</p>
      </div>
      <aside className={styles.statistics} aria-label="إحصاءات الفترة">
        <h3>إحصاءات الفترة</h3>
        <dl className={"price-metrics " + styles.metricList}>{metrics.map(([label, value]) =>
          <div key={label}><dt>{label}</dt><dd><bdi>{value}</bdi></dd></div>
        )}</dl>
        {position !== null && <div className={styles.range}>
          <h4>موقع آخر سعر ضمن النطاق</h4>
          <div className={styles.gauge} role="img" aria-label={"موقع السعر " + integers.format(position) + "٪ من المسافة بين أدنى وأعلى سعر"} dir="ltr">
            <span style={{ left: position + "%" }} />
          </div>
          <div className={styles.rangeEnds} dir="ltr" aria-hidden="true"><span>الأدنى</span><span>الأعلى</span></div>
        </div>}
        {change !== null && <div className={"period-reading " + styles.reading}>
          <h3>قراءة الفترة</h3>
          <p>{change === 0 ? "تساوى سعر البداية والنهاية." : (change > 0 ? "ارتفع السعر من " : "انخفض السعر من ")}
            {change !== 0 && <><bdi>{dollar(first[1])}</bdi> إلى <bdi>{dollar(last[1])}</bdi> خلال الفترة المعروضة.</>}
          </p>
        </div>}
      </aside>
    </div>
    <PriceRiskDetails prices={prices} id={id} days={days} />
  </>;
}

export default function Explorer({ initialQuery, initialCoin }: { initialQuery: string; initialCoin: MarketCoin }) {
  const [input, setInput] = useState(initialQuery);
  const [query, setQuery] = useState(initialQuery);
  const [selected, setSelected] = useState<Coin>(initialCoin);
  const [days, setDays] = useState(7);
  return <div className={styles.explorer}>
    <div className={styles.top}>
      <header className={styles.heading}>
        <h1>تحليل العملات المشفّرة</h1>
        <p>استكشف حركة السعر وحجم التداول والمخاطر التاريخية لكل عملة.</p>
      </header>
      <section className={"crypto-search " + styles.search}>
        <form onSubmit={(event) => { event.preventDefault(); setQuery(input.trim()); }}>
          <label htmlFor="coin">اسم العملة أو رمزها أو عنوان العقد</label>
          <div className={"market-row " + styles.searchRow}>
            <input id="coin" dir="auto" value={input} type="search" maxLength={200} required
              onChange={(event) => { setInput(event.target.value); if (query) setQuery(""); }}
              placeholder="مثال BTC أو Ethereum" />
            <button type="submit" className={styles.searchButton}>بحث</button>
          </div>
        </form>
      </section>
    </div>
    {query && <section className={styles.resultPanel} aria-label="البحث في العملات">
      <SearchResults key={query} query={query} select={(coin) => { setSelected(coin); setInput(coin.name); setQuery(""); }} />
    </section>}
    {!query && <section className={"price-panel " + styles.instrument} aria-label="تحليل العملة المختارة">
      <div className={"price-toolbar " + styles.toolbar}>
        {selected.symbol ? <CoinTitle coin={selected} /> : <DirectoryTitle key={selected.id} id={selected.id} />}
        <div aria-label="فترة التحليل" role="group" className={"period-tabs " + styles.periods}>
          {periods.map((p) => <button key={p.days} aria-pressed={days === p.days} onClick={() => setDays(p.days)}>{p.label}</button>)}
        </div>
      </div>
      <PriceHistory key={selected.id + ":" + days} id={selected.id} days={days} />
    </section>}
  </div>;
}
