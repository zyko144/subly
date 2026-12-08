import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }) });

type Seed = { name: string; slug: string; category: string; domain: string; cancelUrl?: string };

// Cheapest French plan ("à partir de"), in cents, billing cycle, and onboarding grid rank.
// Checked online on 2026-12-08 for: netflix, spotify, deezer, amazon-prime, disney-plus, playstation-plus.
// The others are estimates: check them before launch.
const prices: Record<string, [number, string, number | null]> = {
  "netflix": [799, "monthly", 1],
  "spotify": [1214, "monthly", 2],
  "deezer": [1199, "monthly", 3],
  "amazon-prime": [699, "monthly", 4],
  "disney-plus": [699, "monthly", 5],
  "free": [2999, "monthly", 6],
  "basic-fit": [2499, "monthly", 7],
  "playstation-plus": [999, "monthly", 8],
  "canal-plus": [2499, "monthly", null],
  "max": [999, "monthly", null],
  "paramount-plus": [799, "monthly", null],
  "apple-tv-plus": [999, "monthly", null],
  "crunchyroll": [699, "monthly", null],
  "youtube-premium": [1299, "monthly", null],
  "dazn": [2999, "monthly", null],
  "apple-music": [1099, "monthly", null],
  "amazon-music": [1099, "monthly", null],
  "free-mobile": [1999, "monthly", null],
  "orange": [3999, "monthly", null],
  "sosh": [1599, "monthly", null],
  "sfr": [3499, "monthly", null],
  "red-by-sfr": [1199, "monthly", null],
  "bouygues-telecom": [3499, "monthly", null],
  "b-and-you": [999, "monthly", null],
  "fitness-park": [2999, "monthly", null],
  "keep-cool": [2990, "monthly", null],
  "strava": [5999, "yearly", null],
  "icloud": [299, "monthly", null],
  "google-one": [199, "monthly", null],
  "dropbox": [1199, "monthly", null],
  "microsoft-365": [9999, "yearly", null],
  "chatgpt-plus": [2300, "monthly", null],
  "claude-pro": [2160, "monthly", null],
  "adobe-cc": [6999, "monthly", null],
  "canva-pro": [1200, "monthly", null],
  "nordvpn": [5988, "yearly", null],
  "xbox-game-pass": [1299, "monthly", null],
  "nintendo-switch-online": [1999, "yearly", null],
  "le-monde": [1299, "monthly", null],
  "l-equipe": [999, "monthly", null],
};

const services: Seed[] = [
  // Streaming
  { name: "Netflix", slug: "netflix", category: "streaming", domain: "netflix.com", cancelUrl: "https://www.netflix.com/cancelplan" },
  { name: "Disney+", slug: "disney-plus", category: "streaming", domain: "disneyplus.com" },
  { name: "Amazon Prime", slug: "amazon-prime", category: "streaming", domain: "amazon.fr" },
  { name: "Canal+", slug: "canal-plus", category: "streaming", domain: "canalplus.com" },
  { name: "Max", slug: "max", category: "streaming", domain: "max.com" },
  { name: "Paramount+", slug: "paramount-plus", category: "streaming", domain: "paramountplus.com" },
  { name: "Apple TV+", slug: "apple-tv-plus", category: "streaming", domain: "tv.apple.com" },
  { name: "Crunchyroll", slug: "crunchyroll", category: "streaming", domain: "crunchyroll.com" },
  { name: "YouTube Premium", slug: "youtube-premium", category: "streaming", domain: "youtube.com" },
  { name: "DAZN", slug: "dazn", category: "streaming", domain: "dazn.com" },
  // Music
  { name: "Spotify", slug: "spotify", category: "music", domain: "spotify.com", cancelUrl: "https://www.spotify.com/account/subscription/" },
  { name: "Deezer", slug: "deezer", category: "music", domain: "deezer.com" },
  { name: "Apple Music", slug: "apple-music", category: "music", domain: "music.apple.com" },
  { name: "Amazon Music Unlimited", slug: "amazon-music", category: "music", domain: "music.amazon.fr" },
  // Telecom
  { name: "Free", slug: "free", category: "telecom", domain: "free.fr" },
  { name: "Free Mobile", slug: "free-mobile", category: "telecom", domain: "mobile.free.fr" },
  { name: "Orange", slug: "orange", category: "telecom", domain: "orange.fr" },
  { name: "Sosh", slug: "sosh", category: "telecom", domain: "sosh.fr" },
  { name: "SFR", slug: "sfr", category: "telecom", domain: "sfr.fr" },
  { name: "RED by SFR", slug: "red-by-sfr", category: "telecom", domain: "red-by-sfr.fr" },
  { name: "Bouygues Telecom", slug: "bouygues-telecom", category: "telecom", domain: "bouyguestelecom.fr" },
  { name: "B&You", slug: "b-and-you", category: "telecom", domain: "bouyguestelecom.fr" },
  // Sport
  { name: "Basic-Fit", slug: "basic-fit", category: "sport", domain: "basic-fit.com" },
  { name: "Fitness Park", slug: "fitness-park", category: "sport", domain: "fitnesspark.fr" },
  { name: "Keep Cool", slug: "keep-cool", category: "sport", domain: "keepcool.fr" },
  { name: "Strava", slug: "strava", category: "sport", domain: "strava.com" },
  // Cloud
  { name: "iCloud+", slug: "icloud", category: "cloud", domain: "icloud.com" },
  { name: "Google One", slug: "google-one", category: "cloud", domain: "one.google.com" },
  { name: "Dropbox", slug: "dropbox", category: "cloud", domain: "dropbox.com" },
  { name: "Microsoft 365", slug: "microsoft-365", category: "software", domain: "microsoft.com" },
  // Software / AI
  { name: "ChatGPT Plus", slug: "chatgpt-plus", category: "software", domain: "openai.com" },
  { name: "Claude Pro", slug: "claude-pro", category: "software", domain: "claude.ai" },
  { name: "Adobe Creative Cloud", slug: "adobe-cc", category: "software", domain: "adobe.com" },
  { name: "Canva Pro", slug: "canva-pro", category: "software", domain: "canva.com" },
  { name: "NordVPN", slug: "nordvpn", category: "software", domain: "nordvpn.com" },
  // Gaming
  { name: "Xbox Game Pass", slug: "xbox-game-pass", category: "gaming", domain: "xbox.com" },
  { name: "PlayStation Plus", slug: "playstation-plus", category: "gaming", domain: "playstation.com" },
  { name: "Nintendo Switch Online", slug: "nintendo-switch-online", category: "gaming", domain: "nintendo.com" },
  // Press
  { name: "Le Monde", slug: "le-monde", category: "press", domain: "lemonde.fr" },
  { name: "L'Équipe", slug: "l-equipe", category: "press", domain: "lequipe.fr" },
];

async function main() {
  for (const s of services) {
    const data = {
      name: s.name,
      category: s.category,
      logoUrl: `https://www.google.com/s2/favicons?domain=${s.domain}&sz=128`,
      cancelUrl: s.cancelUrl ?? null,
      defaultAmountCents: prices[s.slug]?.[0] ?? null,
      defaultCycle: prices[s.slug]?.[1] ?? null,
      popularRank: prices[s.slug]?.[2] ?? null,
    };
    await prisma.catalogService.upsert({ where: { slug: s.slug }, update: data, create: { slug: s.slug, ...data } });
  }
  console.log(`Seeded ${services.length} catalog services`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
