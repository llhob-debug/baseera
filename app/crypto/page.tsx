import Explorer from "./Explorer";

export const metadata = { title: "تحليل العملات المشفّرة | بصيرة" };

export default async function CryptoPage({ searchParams }: {
  searchParams: Promise<{ q?: string | string[] }>;
}) {
  const { q } = await searchParams;
  const initialQuery = typeof q === "string" ? q.trim().slice(0, 200) : "";
  return (
    <main id="main-content" className="min-h-screen bg-slate-100 px-4 pb-16 pt-6 text-slate-900">
      <div className="mx-auto max-w-5xl">
        <h1 className="mb-6 mt-4 text-3xl font-bold">تحليل العملات المشفّرة</h1>
        <Explorer key={initialQuery} initialQuery={initialQuery} />
        <p className="mt-6 text-sm text-slate-600">مصدر الأسعار وحجم التداول بالدولار الأمريكي <a className="text-blue-800 underline" href="https://www.coingecko.com/">CoinGecko</a>.</p>
      </div>
    </main>
  );
}
