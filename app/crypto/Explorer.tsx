"use client";

import { useEffect, useState } from "react";
import { Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

type Coin = { id: string; name: string; symbol: string; networks?: string[] };
type Results = { matches: Coin[]; total: number };
type Point = [number, number];
type Chart = { prices: Point[]; volume: Point | null };
const periods = [{ days: 1, label: "يومي" }, { days: 7, label: "أسبوعي" }, { days: 30, label: "شهري" }];
const panel = "rounded-2xl bg-white p-5 shadow-sm sm:p-7";
const price = new Intl.NumberFormat("ar-SA", { maximumSignificantDigits: 7 });
const percent = new Intl.NumberFormat("ar-SA", { maximumFractionDigits: 2, style: "percent" });
const date = new Intl.DateTimeFormat("ar-SA-u-ca-gregory", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });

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
  return <div role="status" className="py-4 text-slate-700">{error || "جارٍ تحميل البيانات…"}
    {error && <button onClick={retry} className="mx-3 text-blue-800 underline">إعادة المحاولة</button>}</div>;
}

function SearchResults({ query, select }: { query: string; select: (coin: Coin) => void }) {
  const { data, error, retry } = useMarketData<Results>("/api/crypto?q=" + encodeURIComponent(query));
  if (!data) return <Status error={error} retry={retry} />;
  if (!data.total) return <p role="status" className="mt-4">لم نجد عملة مطابقة. جرّب الرمز أو عنوان العقد الكامل.</p>;
  return <div className="mt-4">
    {data.total > data.matches.length && <p className="mb-2 text-sm">تظهر أول {data.matches.length} نتيجة. اكتب اسمًا أدق أو عنوان العقد.</p>}
    <ul aria-label="نتائج البحث" className="max-h-64 divide-y overflow-auto rounded-lg border">
      {data.matches.map((coin) => <li key={coin.id}>
        <button className="w-full px-4 py-3 text-start hover:bg-blue-50 focus:bg-blue-50" onClick={() => select(coin)}>
          <bdi className="font-semibold">{coin.name} · {coin.symbol.toUpperCase()}</bdi>
          <bdi className="mx-2 text-sm text-slate-600">{coin.id}</bdi>
          {!!coin.networks?.length && <span> · الشبكة <bdi>{coin.networks.join(" / ")}</bdi></span>}
        </button>
      </li>)}
    </ul>
  </div>;
}

function PriceHistory({ id, days }: { id: string; days: number }) {
  const { data, error, retry } = useMarketData<Chart>("/api/crypto?id=" + encodeURIComponent(id) + "&days=" + days);
  if (!data) return <Status error={error} retry={retry} />;
  if (!data.prices.length) return <p role="status">لا تتوفر أسعار لهذه الفترة.</p>;
  const first = data.prices[0];
  const last = data.prices[data.prices.length - 1];
  const values = data.prices.map((p) => p[1]);
  const change = first[1] > 0 && last[0] > first[0] ? (last[1] - first[1]) / first[1] : null;
  const short = last[0] - first[0] < days * 86400000 * 0.9;
  const metrics = [
    ["آخر سعر", price.format(last[1])],
    ["تغيّر الفترة المتاحة", change === null ? "غير متاح" : percent.format(change)],
    ["أدنى سعر مرصود", price.format(Math.min(...values))],
    ["أعلى سعر مرصود", price.format(Math.max(...values))],
    ["آخر حجم تداول خلال ٢٤ ساعة", data.volume ? price.format(data.volume[1]) : "غير متاح"],
  ];
  return <div>
    <dl className="my-6 grid grid-cols-2 gap-3 sm:grid-cols-3">
      {metrics.map(([label, value]) => <div key={label} className="rounded-xl bg-slate-50 p-3">
        <dt className="text-sm text-slate-600">{label}</dt><dd className="mt-1 text-xl font-semibold"><bdi>{value}</bdi></dd>
      </div>)}
    </dl>
    {last[0] > first[0] && <div dir="ltr" role="group" aria-label="الرسم التاريخي للسعر بالدولار" className="h-72">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data.prices.map(([time, value]) => ({ time, value }))} margin={{ top: 10, right: 12, bottom: 2, left: 0 }}>
          <XAxis dataKey="time" type="number" domain={["dataMin", "dataMax"]} minTickGap={35}
            tickFormatter={(t) => new Date(t).toLocaleString("ar-SA-u-ca-gregory", days === 1 ? { hour: "2-digit", minute: "2-digit" } : { month: "short", day: "numeric" })} />
          <YAxis width={76} domain={["auto", "auto"]} tickFormatter={(n) => price.format(n)} />
          <Tooltip labelFormatter={(t) => date.format(Number(t))} formatter={(n) => [price.format(Number(n)), "السعر بالدولار"]} />
          <Line type="linear" dataKey="value" stroke="#1d4ed8" strokeWidth={2.5} dot={false} isAnimationActive={false} />
        </LineChart>
      </ResponsiveContainer>
    </div>}
    <h3 className="mt-5 font-semibold">قراءة الفترة</h3>
    <p className="mt-1">{change === null ? "البيانات المتاحة لا تكفي لحساب نسبة التغيّر."
      : change === 0 ? "تساوى آخر سعر مع أول سعر مرصود في الفترة."
      : (change > 0 ? "ارتفع السعر" : "انخفض السعر") + " بنسبة " + percent.format(Math.abs(change)) + " بين أول وآخر قراءة متاحة."}</p>
    {short && <p className="mt-2 text-amber-800">السجل المتاح أقصر من الفترة المختارة.</p>}
    <p className="mt-2 text-sm text-slate-600">القراءات من {date.format(first[0])} إلى {date.format(last[0])} بالتوقيت المحلي.</p>
  </div>;
}

export default function Explorer({ initialQuery }: { initialQuery: string }) {
  const [input, setInput] = useState(initialQuery);
  const [query, setQuery] = useState(initialQuery);
  const [selected, setSelected] = useState<Coin>({ id: "bitcoin", name: "Bitcoin", symbol: "BTC" });
  const [days, setDays] = useState(7);
  return <div className="space-y-5">
    <section className={panel}>
      <form onSubmit={(event) => { event.preventDefault(); setQuery(input.trim()); }}>
        <label className="mb-2 block font-semibold" htmlFor="coin">اسم العملة أو رمزها أو عنوان العقد</label>
        <div className="flex gap-2">
          <input id="coin" dir="auto" value={input} type="search" maxLength={200} required
            onChange={(event) => { setInput(event.target.value); setQuery(""); }}
            placeholder="مثال BTC أو Ethereum" className="min-w-0 flex-1 rounded-lg border border-slate-400 px-3 py-2" />
          <button className="rounded-lg bg-blue-700 px-6 py-2 font-semibold text-white">بحث</button>
        </div>
      </form>
      {query && <SearchResults key={query} query={query} select={(coin) => { setSelected(coin); setInput(coin.name); setQuery(""); }} />}
    </section>
    <section className={panel}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-2xl font-bold"><bdi>{selected.name}</bdi> <bdi className="text-base text-slate-600">{selected.symbol.toUpperCase()}</bdi></h2>
        <div aria-label="فترة التحليل" role="group" className="flex gap-1 rounded-lg bg-slate-100 p-1">
          {periods.map((p) => <button key={p.days} aria-pressed={days === p.days} onClick={() => setDays(p.days)}
            className={"rounded-md px-3 py-2 text-sm font-semibold " + (days === p.days ? "bg-blue-700 text-white" : "text-slate-700")}>{p.label}</button>)}
        </div>
      </div>
      <PriceHistory key={selected.id + days} id={selected.id} days={days} />
    </section>
  </div>;
}
