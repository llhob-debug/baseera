import { tickerCoins } from "@/lib/market";
import Explorer from "./Explorer";
import styles from "./market.module.css";

export const metadata = { title: "تحليل العملات المشفّرة | بصيرة" };

export default async function CryptoPage({ searchParams }: {
  searchParams: Promise<{ q?: string | string[]; coin?: string | string[] }>;
}) {
  const { q, coin } = await searchParams;
  const initialQuery = typeof q === "string" ? q.trim().slice(0, 200) : "";
  const coinId = typeof coin === "string" && coin.trim() && coin.length <= 200 && ![".", ".."].includes(coin) ? coin : tickerCoins[0].id;
  const selected = tickerCoins.find((item) => item.id === coinId) ?? { id: coinId, name: coinId, symbol: "" };
  return <main id="main-content" className={styles.page}>
    <Explorer key={initialQuery + ":" + selected.id} initialQuery={initialQuery} initialCoin={selected} />
    <p className={styles.attribution}>بيانات السوق من <a href="https://www.coingecko.com/">CoinGecko</a>. الأوقات المعروضة بتوقيت الرياض.</p>
  </main>;
}
