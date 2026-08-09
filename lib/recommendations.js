// Simple rule-based recommendation engine.
// In your defense, you can describe this as a "decision-support rules engine" —
// you don't need machine learning for a final-year project to be valid.

export function generateRecommendations({ soilMoisture, temperature, humidity, weather }) {
  const recs = [];

  const rainSoon =
    weather?.forecastRainMm !== undefined && weather.forecastRainMm > 2;

  // Irrigation logic
  if (soilMoisture < 30 && rainSoon) {
    recs.push({
      type: "irrigation",
      level: "info",
      message: `Soil moisture is low (${soilMoisture}%), but rain (~${weather.forecastRainMm}mm) is expected soon in Enugu. Irrigation paused to save water.`,
    });
  } else if (soilMoisture < 30 && !rainSoon) {
    recs.push({
      type: "irrigation",
      level: "warning",
      message: `Soil moisture is low (${soilMoisture}%) with no rain expected. Irrigation recommended.`,
    });
  } else if (soilMoisture > 80) {
    recs.push({
      type: "irrigation",
      level: "warning",
      message: `Soil moisture is high (${soilMoisture}%). Avoid additional irrigation to prevent waterlogging/root rot.`,
    });
  } else {
    recs.push({
      type: "irrigation",
      level: "ok",
      message: `Soil moisture (${soilMoisture}%) is within a healthy range.`,
    });
  }

  // Temperature logic
  if (temperature !== undefined) {
    if (temperature > 34) {
      recs.push({
        type: "heat_stress",
        level: "warning",
        message: `High temperature (${temperature}°C) may cause heat stress on crops. Consider shading or irrigating during cooler hours.`,
      });
    } else if (temperature < 15) {
      recs.push({
        type: "cold_stress",
        level: "warning",
        message: `Low temperature (${temperature}°C) detected. Monitor for cold stress on sensitive crops.`,
      });
    }
  }

  // Humidity logic (fungal risk)
  if (humidity !== undefined && humidity > 85) {
    recs.push({
      type: "disease_risk",
      level: "warning",
      message: `High humidity (${humidity}%) increases fungal disease risk. Consider improving airflow/ventilation.`,
    });
  }

  return recs;
}
