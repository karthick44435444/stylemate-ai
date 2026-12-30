import { NextResponse } from "next/server";

function mapWmoCode(code: number): { label: string; kind: "sun" | "cloud" | "rain" } {
  if (code === 0 || code === 1) return { label: "Clear & Sunny", kind: "sun" };
  if (code === 2 || code === 3 || code === 45 || code === 48) return { label: "Partly Cloudy", kind: "cloud" };
  return { label: "Rainy / Showers", kind: "rain" };
}

function getWeatherTip(tempC: number, kind: "sun" | "cloud" | "rain"): string {
  if (kind === "rain") return "Light waterproof layer, dark pants, and weather-safe footwear.";
  if (tempC >= 30) return "Breathable cotton tee or shirt, relaxed fit, and sunglasses.";
  if (tempC >= 24) return "Light shirt or tee paired with chinos or jeans for all-day comfort.";
  if (tempC >= 18) return "Smart casual shirt or overshirt layered with comfortable trousers.";
  return "Cozy hoodie or jacket layered over a neutral base tee.";
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const city = searchParams.get("city")?.trim() || "";
  const latParam = searchParams.get("lat");
  const lonParam = searchParams.get("lon");

  try {
    // 1. Prefer OpenWeather if configured and city or coords given
    const owKey = process.env.OPENWEATHER_API_KEY?.trim();
    if (owKey && !owKey.includes("your-openweather")) {
      const q = latParam && lonParam
        ? `lat=${encodeURIComponent(latParam)}&lon=${encodeURIComponent(lonParam)}`
        : `q=${encodeURIComponent(city || "Chennai")}`;
      const owRes = await fetch(`https://api.openweathermap.org/data/2.5/weather?${q}&units=metric&appid=${owKey}`);
      if (owRes.ok) {
        const ow = (await owRes.json()) as {
          name?: string;
          main?: { temp?: number; humidity?: number; feels_like?: number };
          weather?: Array<{ main?: string; description?: string }>;
          wind?: { speed?: number };
        };
        const tempC = Math.round(ow.main?.temp ?? 26);
        const cond = ow.weather?.[0]?.description ?? ow.weather?.[0]?.main ?? "Clear";
        const kind: "sun" | "cloud" | "rain" = cond.toLowerCase().includes("rain")
          ? "rain"
          : cond.toLowerCase().includes("cloud")
            ? "cloud"
            : "sun";

        return NextResponse.json({
          city: ow.name || city || "Local Weather",
          tempC,
          feelsLikeC: Math.round(ow.main?.feels_like ?? tempC),
          humidity: ow.main?.humidity ?? 60,
          windKmh: Math.round((ow.wind?.speed ?? 3) * 3.6),
          condition: cond.charAt(0).toUpperCase() + cond.slice(1),
          kind,
          tip: getWeatherTip(tempC, kind),
          source: "openweather"
        });
      }
    }

    // 2. Free zero-key fallback: Open-Meteo
    let lat = latParam ? Number(latParam) : 13.0827;
    let lon = lonParam ? Number(lonParam) : 80.2707;
    let resolvedCity = city || "Chennai";

    if (city && (!latParam || !lonParam)) {
      const geoRes = await fetch(
        `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1`
      );
      if (geoRes.ok) {
        const geo = (await geoRes.json()) as {
          results?: Array<{ latitude: number; longitude: number; name: string }>;
        };
        if (geo.results?.[0]) {
          lat = geo.results[0].latitude;
          lon = geo.results[0].longitude;
          resolvedCity = geo.results[0].name;
        }
      }
    }

    const omRes = await fetch(
      `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m`
    );
    if (!omRes.ok) {
      throw new Error(`Weather API failed (${omRes.status})`);
    }
    const om = (await omRes.json()) as {
      current?: {
        temperature_2m?: number;
        apparent_temperature?: number;
        relative_humidity_2m?: number;
        weather_code?: number;
        wind_speed_10m?: number;
      };
    };

    const tempC = Math.round(om.current?.temperature_2m ?? 27);
    const { label, kind } = mapWmoCode(om.current?.weather_code ?? 0);

    return NextResponse.json({
      city: resolvedCity,
      tempC,
      feelsLikeC: Math.round(om.current?.apparent_temperature ?? tempC),
      humidity: Math.round(om.current?.relative_humidity_2m ?? 60),
      windKmh: Math.round(om.current?.wind_speed_10m ?? 10),
      condition: label,
      kind,
      tip: getWeatherTip(tempC, kind),
      source: "open-meteo"
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to load live weather right now." },
      { status: 502 }
    );
  }
}
