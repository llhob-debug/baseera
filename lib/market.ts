export const tickerCoins = [
  { id: "bitcoin", name: "بيتكوين", symbol: "BTC" },
  { id: "ethereum", name: "إيثريوم", symbol: "ETH" },
  { id: "solana", name: "سولانا", symbol: "SOL" },
  { id: "binancecoin", name: "بي إن بي", symbol: "BNB" },
  { id: "ripple", name: "ريبل", symbol: "XRP" },
  { id: "dogecoin", name: "دوجكوين", symbol: "DOGE" },
  { id: "cardano", name: "كاردانو", symbol: "ADA" },
  { id: "tether", name: "تيثر", symbol: "USDT" },
];
export type MarketCoin = (typeof tickerCoins)[number];
export type Quote = MarketCoin & { price: number; change24h: number | null; updatedAt: number };
export const tickerSeconds = 600;
const formatPrice = new Intl.NumberFormat("en-US", { maximumSignificantDigits: 7, maximumFractionDigits: 18 });
const formatChange = new Intl.NumberFormat("en-US", { style: "percent", signDisplay: "exceptZero", maximumFractionDigits: 2 });
export const dollar = (value: number) => "$" + formatPrice.format(value);
export const signedChange = (ratio: number) => formatChange.format(ratio);
export const marketDate = new Intl.DateTimeFormat("ar-SA-u-ca-gregory", {
  timeZone: "Asia/Riyadh", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit",
});
