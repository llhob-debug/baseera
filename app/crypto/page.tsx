import { tickerCoins } from "@/lib/market";
import Explorer from "./Explorer";

export const metadata = { title: "تحليل العملات المشفّرة | بصيرة" };

export default async function CryptoPage({ searchParams }: {
  searchParams: Promise<{ q?: string | string[]; coin?: string | string[] }>;
}) {
  const { q, coin } = await searchParams;
  const initialQuery = typeof q === "string" ? q.trim().slice(0, 200) : "";
  const coinId = typeof coin === "string" && coin.trim() && coin.length <= 200 && ![".", ".."].includes(coin) ? coin : tickerCoins[0].id;
  const selected = tickerCoins.find((item) => item.id === coinId) ?? { id: coinId, name: coinId, symbol: "" };
  return <main id="main-content" className="crypto-page">
    <header className="section-heading">
      <h1>تحليل العملات المشفّرة</h1>
      <p>اختر عملة واقرأ حركة سعرها وحجم تداولها بالدولار الأمريكي.</p>
    </header>
    <Explorer key={initialQuery + ":" + selected.id} initialQuery={initialQuery} initialCoin={selected} />
    <p className="source-note">بيانات السوق من <a href="https://www.coingecko.com/">CoinGecko</a>. الأوقات المعروضة بتوقيت الرياض.</p>
  </main>;
}
