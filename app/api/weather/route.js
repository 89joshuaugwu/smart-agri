import { NextResponse } from "next/server";

const OWM_API_KEY = process.env.OPENWEATHERMAP_API_KEY;
// Enugu, Nigeria coordinates
const LAT = 6.4413;
const LON = 7.4988;

export async function GET() {
  try {
    if (!OWM_API_KEY) {
      return NextResponse.json(
        { error: "Missing OPENWEATHERMAP_API_KEY env var" },
        { status: 500 }
      );
    }

    // Current weather
    const currentRes = await fetch(
      `https://api.openweathermap.org/data/2.5/weather?lat=${LAT}&lon=${LON}&units=metric&appid=${OWM_API_KEY}`
    );
    const current = await currentRes.json();

    // 3-hour step forecast (used to estimate rain in the next ~24h)
    const forecastRes = await fetch(
      `https://api.openweathermap.org/data/2.5/forecast?lat=${LAT}&lon=${LON}&units=metric&appid=${OWM_API_KEY}`
    );
    const forecast = await forecastRes.json();

    const next8Slots = forecast?.list?.slice(0, 8) || []; // next ~24 hours
    const forecastRainMm = next8Slots.reduce(
      (sum, slot) => sum + (slot.rain?.["3h"] || 0),
      0
    );

    return NextResponse.json({
      location: "Enugu State, Nigeria",
      temperature: current?.main?.temp,
      humidity: current?.main?.humidity,
      description: current?.weather?.[0]?.description,
      forecastRainMm: Math.round(forecastRainMm * 10) / 10,
    });
  } catch (err) {
    console.error("Error fetching weather:", err);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
