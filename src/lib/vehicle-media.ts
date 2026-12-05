export type VehicleStockPhoto = {
  id: string;
  previewUrl: string;
  fullUrl: string;
  label: string;
  source: "google" | "wikimedia" | "pixabay";
};

export type ParsedVehicleSpecs = {
  name?: string;
  type?: string;
  make?: string;
  model?: string;
  year?: string;
  fuelType?: string;
  vin?: string;
  photoQuery?: string;
};

const COMMON_MAKES = [
  "Toyota",
  "Honda",
  "Mitsubishi",
  "Suzuki",
  "Nissan",
  "Ford",
  "Hyundai",
  "Kia",
  "Mazda",
  "Subaru",
  "Isuzu",
  "Chevrolet",
  "Geely",
  "BYD",
  "MG",
  "Chery",
  "Yamaha",
  "Kawasaki",
  "Ducati",
  "Vespa",
  "BMW",
  "Mercedes-Benz",
  "Audi",
  "Lexus",
  "Volkswagen",
  "Volvo",
] as const;

const MOTO_KEYWORDS = /moto|scooter|bike|click|nmax|aerox|pcx|raider|sniper|mio|adv|vespa|ninja|cbr|r15|r3|duke/i;
const SUV_KEYWORDS = /fortuner|montero|everest|cr-v|crv|rav4|innova|xpander|ertiga|avanza|veloz|hiace|rush|terra|mu-x|mux|suv|van/i;
const TRUCK_KEYWORDS = /hilux|ranger|strada|triton|navara|d-max|dmax|f-150|pickup|truck/i;

export function isValidStockMediaUrl(url: string): boolean {
  try {
    const trimmed = url.trim();
    if (!trimmed || trimmed.length > 500) return false;
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "https:") return false;
    const host = parsed.hostname.toLowerCase();
    if (
      host === "localhost" ||
      host.startsWith("127.") ||
      host.startsWith("10.") ||
      host.startsWith("192.168.") ||
      host.startsWith("169.254.") ||
      host === "::1"
    ) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

/**
 * Searches Google Custom Search JSON API for exact vehicle photos when GOOGLE_CSE_API_KEY and GOOGLE_CSE_CX are set.
 */
export async function searchGoogleVehiclePhotos(
  query: string,
  limit = 6
): Promise<VehicleStockPhoto[]> {
  const apiKey = process.env.GOOGLE_CSE_API_KEY?.trim();
  const cx = process.env.GOOGLE_CSE_CX?.trim();
  if (!apiKey || !cx) return [];

  const q = query.trim().slice(0, 100);
  if (!q) return [];

  const url = new URL("https://www.googleapis.com/customsearch/v1");
  url.searchParams.set("key", apiKey);
  url.searchParams.set("cx", cx);
  url.searchParams.set("q", q);
  url.searchParams.set("searchType", "image");
  url.searchParams.set("imgType", "photo");
  url.searchParams.set("safe", "active");
  url.searchParams.set("num", String(Math.min(10, Math.max(1, limit))));

  try {
    const res = await fetch(url.toString(), {
      next: { revalidate: 3600 },
      signal: AbortSignal.timeout(8_000),
    });
    if (!res.ok) return [];
    const data = (await res.json()) as {
      items?: {
        link?: string;
        title?: string;
        image?: { thumbnailLink?: string };
      }[];
    };
    const photos: VehicleStockPhoto[] = [];
    for (const [idx, item] of (data.items ?? []).entries()) {
      if (!item.link || !isValidStockMediaUrl(item.link)) continue;
      const thumb = item.image?.thumbnailLink && isValidStockMediaUrl(item.image.thumbnailLink)
        ? item.image.thumbnailLink
        : item.link;
      photos.push({
        id: `gcse-${idx}`,
        previewUrl: thumb,
        fullUrl: item.link,
        label: item.title ?? q,
        source: "google",
      });
      if (photos.length >= limit) break;
    }
    return photos;
  } catch {
    return [];
  }
}

export function inferVehicleTypeFromText(text: string): string {
  if (MOTO_KEYWORDS.test(text)) return "Motorcycle";
  if (TRUCK_KEYWORDS.test(text)) return "Truck";
  if (SUV_KEYWORDS.test(text)) return "SUV / Van";
  return "Car";
}

const COLOR_WORDS = new Set([
  "black",
  "white",
  "gray",
  "grey",
  "silver",
  "red",
  "blue",
  "green",
  "yellow",
  "orange",
  "brown",
  "gold",
  "beige",
  "maroon",
  "matte",
  "pearl",
]);

const FILLER_PHRASES = /\b(?:from\s+ph|from\s+philippines|philippines|ph)\b/gi;

/**
 * Parses a free-form vehicle query like "2019 Toyota Vios" or "Honda Click Gray" into structured form specs.
 */
export function parseVehicleSearchQuery(rawQuery: string): ParsedVehicleSpecs {
  const cleaned = rawQuery.trim().replace(/\s+/g, " ");
  if (!cleaned) return {};

  const yearMatch = /\b(19[5-9]\d|20[0-3]\d)\b/.exec(cleaned);
  const year = yearMatch ? yearMatch[1] : undefined;
  let rest = yearMatch ? cleaned.replace(yearMatch[0], "").trim() : cleaned;
  rest = rest.replace(FILLER_PHRASES, "").replace(/\s+/g, " ").trim();

  let make: string | undefined;
  for (const candidate of COMMON_MAKES) {
    const re = new RegExp(`\\b${candidate}\\b`, "i");
    if (re.test(rest)) {
      make = candidate;
      rest = rest.replace(re, "").trim();
      break;
    }
  }

  const tokens = rest.split(/\s+/).filter(Boolean);
  if (!make && tokens.length >= 2) {
    make = tokens[0].charAt(0).toUpperCase() + tokens[0].slice(1);
    tokens.shift();
  }

  const modelTokens = tokens.filter((t) => !COLOR_WORDS.has(t.toLowerCase()));
  const model = (modelTokens.length > 0 ? modelTokens : tokens).join(" ") || undefined;
  const type = inferVehicleTypeFromText(cleaned);
  const photoQuery = cleaned.replace(FILLER_PHRASES, "").replace(/\s+/g, " ").trim() || cleaned;

  return {
    name: [year, make, model].filter(Boolean).join(" ") || cleaned,
    type,
    make,
    model,
    year,
    photoQuery,
  };
}

/**
 * Decodes a 17-character VIN using the free NHTSA vPIC API.
 */
export async function decodeVinSpecs(vin: string): Promise<ParsedVehicleSpecs | null> {
  const normalized = vin.trim().toUpperCase();
  if (!/^[A-HJ-NPR-Z0-9]{17}$/.test(normalized)) return null;

  try {
    const res = await fetch(
      `https://vpic.nhtsa.dot.gov/api/vehicles/DecodeVinValuesExtended/${encodeURIComponent(normalized)}?format=json`,
      { signal: AbortSignal.timeout(8_000) }
    );
    if (!res.ok) return null;
    const data = (await res.json()) as {
      Results?: {
        Make?: string;
        Model?: string;
        ModelYear?: string;
        VehicleType?: string;
        FuelTypePrimary?: string;
      }[];
    };
    const row = data.Results?.[0];
    if (!row || !row.Make) return null;
    const rawType = `${row.VehicleType ?? ""} ${row.Model ?? ""}`;
    return {
      vin: normalized,
      make: row.Make.trim(),
      model: row.Model?.trim() || undefined,
      year: /^\d{4}$/.test(row.ModelYear ?? "") ? row.ModelYear : undefined,
      fuelType: row.FuelTypePrimary?.trim() || undefined,
      type: inferVehicleTypeFromText(rawType),
      name: [row.ModelYear, row.Make, row.Model].filter(Boolean).join(" ").trim() || undefined,
    };
  } catch {
    return null;
  }
}

export function buildWikimediaIntitleQuery(query: string): string {
  const tokens = query
    .replace(FILLER_PHRASES, " ")
    .replace(/[^\p{L}\p{N}\s-]/gu, " ")
    .split(/\s+/)
    .map((t) => t.trim())
    .filter((t) => t.length >= 2 && !COLOR_WORDS.has(t.toLowerCase()));
  if (tokens.length === 0) return "";
  return `${tokens.slice(0, 4).map((t) => `intitle:${t}`).join(" ")} filetype:bitmap`;
}

async function fetchWikimediaIntitle(
  gsrsearch: string,
  limit: number,
  fallbackLabel: string
): Promise<VehicleStockPhoto[]> {
  if (!gsrsearch) return [];
  const url = new URL("https://commons.wikimedia.org/w/api.php");
  url.searchParams.set("action", "query");
  url.searchParams.set("generator", "search");
  url.searchParams.set("gsrnamespace", "6");
  url.searchParams.set("gsrsearch", gsrsearch);
  url.searchParams.set("gsrlimit", String(Math.min(12, limit * 2)));
  url.searchParams.set("prop", "imageinfo");
  url.searchParams.set("iiprop", "url|mime");
  url.searchParams.set("iiurlwidth", "640");
  url.searchParams.set("format", "json");
  url.searchParams.set("origin", "*");

  try {
    const res = await fetch(url.toString(), {
      headers: { "User-Agent": "SigamitVehicleLog/1.0" },
      next: { revalidate: 3600 },
      signal: AbortSignal.timeout(8_000),
    });
    if (!res.ok) return [];
    const json = (await res.json()) as {
      query?: {
        pages?: Record<
          string,
          {
            pageid: number;
            title?: string;
            imageinfo?: { url?: string; thumburl?: string; mime?: string }[];
          }
        >;
      };
    };

    const photos: VehicleStockPhoto[] = [];
    for (const page of Object.values(json.query?.pages ?? {})) {
      const info = page.imageinfo?.[0];
      if (!info?.url || !info.mime) continue;
      if (!["image/jpeg", "image/png", "image/webp"].includes(info.mime)) continue;
      if (!info.url.startsWith("https://upload.wikimedia.org/")) continue;
      const imageUrl = info.thumburl || info.url;
      if (!isValidStockMediaUrl(imageUrl)) continue;
      photos.push({
        id: `wm-${page.pageid}`,
        previewUrl: imageUrl,
        fullUrl: imageUrl,
        label: (page.title ?? fallbackLabel).replace(/^File:/i, "").replace(/\.[a-z0-9]+$/i, ""),
        source: "wikimedia",
      });
      if (photos.length >= limit) break;
    }
    return photos;
  } catch {
    return [];
  }
}

/**
 * Searches Wikimedia Commons using intitle: matching so unrelated descriptions never pollute results,
 * with Wikipedia article infobox images as a secondary match.
 */
export async function searchWikimediaVehiclePhotos(
  query: string,
  limit = 6
): Promise<VehicleStockPhoto[]> {
  const q = query.trim().slice(0, 80);
  if (!q) return [];

  const strictQuery = buildWikimediaIntitleQuery(q);
  const strictPhotos = await fetchWikimediaIntitle(strictQuery, limit, q);
  if (strictPhotos.length >= limit) return strictPhotos;

  const seen = new Set(strictPhotos.map((p) => p.fullUrl));
  const merged = [...strictPhotos];

  // Try without year if the query included a year and returned few results.
  const withoutYear = q.replace(/\b(19[5-9]\d|20[0-3]\d)\b/g, "").replace(/\s+/g, " ").trim();
  if (withoutYear && withoutYear !== q) {
    const broaderQuery = buildWikimediaIntitleQuery(withoutYear);
    if (broaderQuery && broaderQuery !== strictQuery) {
      const broader = await fetchWikimediaIntitle(broaderQuery, limit - merged.length, withoutYear);
      for (const photo of broader) {
        if (!seen.has(photo.fullUrl)) {
          seen.add(photo.fullUrl);
          merged.push(photo);
        }
      }
    }
  }

  return merged.slice(0, limit);
}

export function normalizeVehicleType(raw?: string): string | undefined {
  if (!raw) return undefined;
  const lower = raw.trim().toLowerCase();
  if (lower.includes("motor") || lower.includes("scooter") || lower.includes("bike")) {
    return "Motorcycle";
  }
  if (lower.includes("truck") || lower.includes("pickup")) {
    return "Truck";
  }
  if (lower.includes("suv") || lower.includes("van") || lower.includes("mpv") || lower.includes("crossover")) {
    return "SUV / Van";
  }
  if (lower.includes("car") || lower.includes("sedan") || lower.includes("hatch") || lower.includes("coupe")) {
    return "Car";
  }
  return undefined;
}

/**
 * Uses Gemini (when GEMINI_API_KEY is configured) to identify exact vehicle specs
 * and a clean image search query from free-form text (including regional PH models).
 */
export async function lookupVehicleSpecsWithGemini(
  rawQuery: string
): Promise<ParsedVehicleSpecs | null> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  const query = rawQuery.trim().slice(0, 140);
  if (!apiKey || !query) return null;

  const prompt = [
    "You are a vehicle identification assistant (including Southeast Asian / Philippine cars, motorcycles, and commercial trucks such as Honda Click, Sobida, Fuso, Isuzu, etc.).",
    `Identify the vehicle described by: "${query}"`,
    "Return ONLY valid JSON with these optional string keys:",
    '- "name": clean display name (e.g. "Honda Click 125i Gray" or "Sobida Cargo Truck")',
    '- "type": MUST be one of "Car", "Motorcycle", "SUV / Van", "Truck"',
    '- "make": manufacturer/brand (e.g. "Honda", "Sobida", "Toyota")',
    '- "model": clean model name WITHOUT colors or filler words like "from PH" (e.g. "Click 125i", "Vios", "Cargo Truck")',
    '- "year": 4-digit year string if known or implied, otherwise omit',
    '- "fuelType": e.g. "Gasoline", "Diesel", "Electric", "Hybrid"',
    '- "photoQuery": concise 2-5 word query ideal for finding an accurate photo of this exact vehicle (keep color if specified, drop words like "from PH")',
  ].join("\n");

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`;

  try {
    const res = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.1,
          responseMimeType: "application/json",
        },
      }),
      signal: AbortSignal.timeout(8_000),
    });
    if (!res.ok) return null;
    const payload = (await res.json()) as {
      candidates?: { content?: { parts?: { text?: string }[] } }[];
    };
    const rawText = payload.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawText) return null;

    const jsonText = rawText.replace(/^```json\s*/i, "").replace(/```$/i, "").trim();
    const parsed = JSON.parse(jsonText) as Record<string, unknown>;
    const str = (key: string) =>
      typeof parsed[key] === "string" && parsed[key].trim() ? parsed[key].trim() : undefined;

    const make = str("make");
    const model = str("model");
    const yearRaw = str("year");
    const year = yearRaw && /^(19[5-9]\d|20[0-3]\d)$/.test(yearRaw) ? yearRaw : undefined;
    const type = normalizeVehicleType(str("type")) ?? inferVehicleTypeFromText(query);
    const name = str("name") ?? ([year, make, model].filter(Boolean).join(" ") || query);

    return {
      name,
      type,
      make,
      model,
      year,
      fuelType: str("fuelType"),
      photoQuery: str("photoQuery") ?? ([year, make, model].filter(Boolean).join(" ") || query),
    };
  } catch {
    return null;
  }
}

/**
 * Looks up vehicle specs (via VIN, Gemini, or text parsing) and fetches accurate model photos
 * from Google Custom Search (when enabled), Wikimedia Commons, with Pixabay fallback in the route.
 */
export async function lookupVehicleAndPhotos(rawQuery: string): Promise<{
  specs: ParsedVehicleSpecs;
  photos: VehicleStockPhoto[];
}> {
  const trimmed = rawQuery.trim();
  const isVin = /^[A-HJ-NPR-Z0-9]{17}$/i.test(trimmed);
  const fallbackSpecs = parseVehicleSearchQuery(trimmed);
  let specs: ParsedVehicleSpecs;
  if (isVin) {
    specs = (await decodeVinSpecs(trimmed)) ?? fallbackSpecs;
  } else {
    const aiSpecs = await lookupVehicleSpecsWithGemini(trimmed);
    specs = aiSpecs ? { ...fallbackSpecs, ...aiSpecs } : fallbackSpecs;
  }

  const photoQuery =
    specs.photoQuery?.trim() ||
    [specs.year, specs.make, specs.model].filter(Boolean).join(" ").trim() ||
    trimmed;
  const googlePhotos = await searchGoogleVehiclePhotos(photoQuery, 6);
  if (googlePhotos.length >= 3) {
    return { specs, photos: googlePhotos };
  }

  const wikiPhotos = await searchWikimediaVehiclePhotos(photoQuery, 6 - googlePhotos.length);
  return { specs, photos: [...googlePhotos, ...wikiPhotos] };
}
