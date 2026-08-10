import { NextResponse } from "next/server";
import { db } from "@/lib/firebase";
import {
  collection,
  addDoc,
  query,
  orderBy,
  limit,
  getDocs,
  serverTimestamp,
  writeBatch,
} from "firebase/firestore";

const DEVICE_API_KEY = process.env.DEVICE_API_KEY || "farm-esp32-secret-key";

// Called by the ESP32 (real or Wokwi-simulated) to push a new reading
export async function POST(request) {
  try {
    const apiKey = request.headers.get("x-api-key");
    if (apiKey !== DEVICE_API_KEY) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { deviceId, temperature, humidity, soilMoisture } = body;

    if (
      typeof temperature !== "number" ||
      typeof humidity !== "number" ||
      typeof soilMoisture !== "number"
    ) {
      return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
    }

    const docRef = await addDoc(collection(db, "sensorReadings"), {
      deviceId: deviceId || "unknown-device",
      temperature,
      humidity,
      soilMoisture,
      createdAt: serverTimestamp(),
    });

    return NextResponse.json({ success: true, id: docRef.id });
  } catch (err) {
    console.error("Error saving sensor data:", err);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}

// Used by the dashboard to fetch recent readings
export async function GET() {
  try {
    const q = query(
      collection(db, "sensorReadings"),
      orderBy("createdAt", "desc"),
      limit(50)
    );
    const snapshot = await getDocs(q);
    const readings = snapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
      createdAt: doc.data().createdAt?.toDate?.() || null,
    }));

    return NextResponse.json({ readings: readings.reverse() });
  } catch (err) {
    console.error("Error fetching sensor data:", err);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}

// Wipes all sensor readings — used by the "Clear Demo Data" button on the
// dashboard to reset before a fresh demo/defense run.
export async function DELETE() {
  try {
    const snapshot = await getDocs(collection(db, "sensorReadings"));
    const batch = writeBatch(db);
    snapshot.docs.forEach((docSnap) => batch.delete(docSnap.ref));
    await batch.commit();

    return NextResponse.json({ success: true, deleted: snapshot.docs.length });
  } catch (err) {
    console.error("Error clearing sensor data:", err);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
