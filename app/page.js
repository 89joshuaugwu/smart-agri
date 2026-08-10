"use client";

import { useEffect, useMemo, useState } from "react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import CropHealthSection from "@/components/CropHealthSection";
import AuthGate from "@/components/AuthGate";

const RANGE_OPTIONS = [
  { value: "1h", label: "Last 1 hour", ms: 60 * 60 * 1000 },
  { value: "24h", label: "Last 24 hours", ms: 24 * 60 * 60 * 1000 },
  { value: "all", label: "All time", ms: null },
];

export default function Dashboard() {
  return (
    <AuthGate>
      <DashboardContent />
    </AuthGate>
  );
}

function DashboardContent() {
  const [readings, setReadings] = useState([]);
  const [weather, setWeather] = useState(null);
  const [recommendations, setRecommendations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [range, setRange] = useState("24h");
  const [clearing, setClearing] = useState(false);

  async function loadData() {
    try {
      const [sensorRes, weatherRes] = await Promise.all([
        fetch("/api/sensor-data").then((r) => r.json()),
        fetch("/api/weather").then((r) => r.json()),
      ]);

      setReadings(sensorRes.readings || []);
      setWeather(weatherRes);

      if (sensorRes.readings?.length > 0) {
        const latest = sensorRes.readings[sensorRes.readings.length - 1];
        const recsRes = await fetch("/api/recommendations", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...latest, weather: weatherRes }),
        }).then((r) => r.json());
        setRecommendations(recsRes.recommendations || []);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
    const interval = setInterval(loadData, 15000); // refresh every 15s
    return () => clearInterval(interval);
  }, []);

  async function handleClearDemoData() {
    if (!confirm("This deletes ALL sensor readings permanently. Continue?")) return;
    setClearing(true);
    try {
      await fetch("/api/sensor-data", { method: "DELETE" });
      await loadData();
    } catch (err) {
      console.error(err);
    } finally {
      setClearing(false);
    }
  }

  const latest = readings[readings.length - 1];

  const filteredReadings = useMemo(() => {
    const opt = RANGE_OPTIONS.find((o) => o.value === range);
    if (!opt?.ms) return readings;
    const cutoff = Date.now() - opt.ms;
    return readings.filter((r) => r.createdAt && new Date(r.createdAt).getTime() >= cutoff);
  }, [readings, range]);

  const chartData = filteredReadings.map((r) => ({
    time: r.createdAt ? new Date(r.createdAt).toLocaleTimeString() : "",
    "Soil Moisture (%)": r.soilMoisture,
    "Temperature (°C)": r.temperature,
    "Humidity (%)": r.humidity,
  }));

  return (
    <main className="max-w-6xl mx-auto p-6 space-y-6">
      <header>
        <h1 className="text-2xl font-bold text-green-800">
          Smart Agriculture Dashboard
        </h1>
        <p className="text-slate-500">Enugu State — Live Farm Monitoring</p>
      </header>

      {/* Current readings */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard
          label="Soil Moisture"
          value={latest ? `${latest.soilMoisture}%` : "—"}
          color="bg-amber-100 text-amber-800"
        />
        <StatCard
          label="Temperature"
          value={latest ? `${latest.temperature}°C` : "—"}
          color="bg-red-100 text-red-800"
        />
        <StatCard
          label="Humidity"
          value={latest ? `${latest.humidity}%` : "—"}
          color="bg-blue-100 text-blue-800"
        />
      </section>

      {/* Weather panel */}
      <section className="bg-white rounded-xl shadow p-4">
        <h2 className="font-semibold mb-2">Weather — {weather?.location || "Enugu State"}</h2>
        {weather && !weather.error ? (
          <div className="flex gap-6 text-sm text-slate-600">
            <span>🌡️ {weather.temperature}°C</span>
            <span>💧 {weather.humidity}% humidity</span>
            <span>☁️ {weather.description}</span>
            <span>🌧️ ~{weather.forecastRainMm}mm expected (next 24h)</span>
          </div>
        ) : (
          <p className="text-sm text-slate-400">
            Weather unavailable — add OPENWEATHERMAP_API_KEY to your environment variables.
          </p>
        )}
      </section>

      {/* Chart */}
      <section className="bg-white rounded-xl shadow p-4 h-[26rem]">
        <div className="flex items-center justify-between mb-2 flex-wrap gap-2">
          <h2 className="font-semibold">Sensor Trends</h2>
          <div className="flex items-center gap-2">
            <select
              value={range}
              onChange={(e) => setRange(e.target.value)}
              className="text-xs border rounded-lg px-2 py-1"
            >
              {RANGE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
            <button
              onClick={handleClearDemoData}
              disabled={clearing}
              className="text-xs text-red-600 border border-red-200 rounded-lg px-2 py-1 disabled:opacity-50"
            >
              {clearing ? "Clearing..." : "Clear Demo Data"}
            </button>
          </div>
        </div>
        {chartData.length > 0 ? (
          <ResponsiveContainer width="100%" height="90%">
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="time" fontSize={11} />
              <YAxis fontSize={11} />
              <Tooltip />
              <Legend />
              <Line type="monotone" dataKey="Soil Moisture (%)" stroke="#d97706" strokeWidth={2} dot={false} />
              <Line type="monotone" dataKey="Temperature (°C)" stroke="#dc2626" strokeWidth={2} dot={false} />
              <Line type="monotone" dataKey="Humidity (%)" stroke="#2563eb" strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        ) : (
          <p className="text-sm text-slate-400">
            {loading ? "Loading..." : "No sensor data yet. Start the Wokwi simulation to send readings."}
          </p>
        )}
      </section>

      {/* Recommendations */}
      <section className="bg-white rounded-xl shadow p-4">
        <h2 className="font-semibold mb-2">Recommendations</h2>
        {recommendations.length > 0 ? (
          <ul className="space-y-2">
            {recommendations.map((rec, i) => (
              <li
                key={i}
                className={`p-3 rounded-lg text-sm ${
                  rec.level === "warning"
                    ? "bg-red-50 text-red-700"
                    : rec.level === "info"
                    ? "bg-blue-50 text-blue-700"
                    : "bg-green-50 text-green-700"
                }`}
              >
                {rec.message}
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-slate-400">No recommendations yet.</p>
        )}
      </section>

      {/* Crop health photo upload + gallery */}
      <CropHealthSection />
    </main>
  );
}

function StatCard({ label, value, color }) {
  return (
    <div className={`rounded-xl p-4 shadow ${color}`}>
      <p className="text-xs uppercase tracking-wide opacity-70">{label}</p>
      <p className="text-3xl font-bold">{value}</p>
    </div>
  );
}
