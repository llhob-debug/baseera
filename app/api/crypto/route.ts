type Coin = { id: string; name: string; symbol: string; platforms: Record<string, string> };
type Point = [number, number];
const aliases = new Map(Object.entries({
  "بيتكوين": "bitcoin", "بتكوين": "bitcoin", "إيثريوم": "ethereum", "ايثريوم": "ethereum",
  "إيثيريوم": "ethereum", "سولانا": "solana", "دوجكوين": "dogecoin", "ريبل": "ripple",
}));

class ProviderError extends Error {
  constructor(readonly status: number) { super("CoinGecko"); }
}
async function upstream<T>(path: string, cacheSeconds?: number): Promise<T> {
  const key = process.env.COINGECKO_DEMO_API_KEY;
  const response = await fetch("https://api.coingecko.com/api/v3" + path, {
    headers: key ? { "x-cg-demo-api-key": key } : {},
    signal: AbortSignal.timeout(18000),
    ...(cacheSeconds ? { next: { revalidate: cacheSeconds } } : { cache: "no-store" as const }),
  });
  if (!response.ok) throw new ProviderError(response.status);
  return response.json();
}

let directory: Promise<Coin[]> | undefined;
let expires = 0;
function coins() {
  if (!directory || Date.now() >= expires) {
    expires = Date.now() + 3600000;
    directory = upstream<Coin[]>("/coins/list?include_platform=true").catch((error) => {
      directory = undefined;
      throw error;
    });
  }
  return directory;
}
function sameAddress(input: string, address: string) {
  return /^0x[0-9a-f]+$/i.test(input)
    ? input.toLowerCase() === address.toLowerCase() : input === address;
}
async function search(input: string) {
  const query = aliases.get(input) ?? input.toLowerCase();
  const hits = [];
  for (const coin of await coins()) {
    const networks = Object.entries(coin.platforms || {})
      .filter(([, address]) => address && sameAddress(input, address)).map(([network]) => network);
    const fields = [coin.id, coin.symbol, coin.name].map((field) => field.toLowerCase());
    const rank = fields[0] === query || networks.length ? 0 : fields.includes(query) ? 1
      : fields.some((field) => field.startsWith(query)) ? 2
      : fields.some((field) => field.includes(query)) ? 3 : 4;
    if (rank < 4) hits.push({ id: coin.id, name: coin.name, symbol: coin.symbol, networks, rank });
  }
  hits.sort((a, b) => a.rank - b.rank || a.id.localeCompare(b.id));
  return { matches: hits.slice(0, 60), total: hits.length };
}

function points(data: Point[] | undefined): Point[] {
  if (!Array.isArray(data)) return [];
  return data.filter((p) => Array.isArray(p) && Number.isFinite(p[0]) && p[0] > 0 &&
    Number.isFinite(p[1]) && p[1] >= 0).sort((a, b) => a[0] - b[0]);
}

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const q = params.get("q")?.trim();
  const id = params.get("id");
  const days = params.get("days");
  try {
    if (q && q.length <= 200) return Response.json(await search(q));
    if (!id || id.length > 200 || id === "." || id === ".." || !["1", "7", "30"].includes(days || "")) {
      return Response.json({ error: "تحقق من اسم العملة والفترة." }, { status: 400 });
    }
    const chart = await upstream<{ prices: Point[]; total_volumes?: Point[] }>(
      "/coins/" + encodeURIComponent(id) + "/market_chart?vs_currency=usd&days=" + days, 120);
    const volumes = points(chart.total_volumes);
    return Response.json({ prices: points(chart.prices), volume: volumes.at(-1) ?? null });
  } catch (error) {
    const status = error instanceof ProviderError ? error.status : 503;
    const message = status === 429 ? "بلغ مصدر البيانات حد الطلبات. أعد المحاولة بعد قليل."
      : status === 404 ? "تعذّر العثور على سجل لهذه العملة."
      : "تعذّر الاتصال بمصدر بيانات العملات. أعد المحاولة.";
    return Response.json({ error: message }, { status: [429, 404].includes(status) ? status : 503 });
  }
}
