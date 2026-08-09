import { NextResponse } from "next/server";
import { generateRecommendations } from "@/lib/recommendations";

export async function POST(request) {
  try {
    const body = await request.json();
    const recommendations = generateRecommendations(body);
    return NextResponse.json({ recommendations });
  } catch (err) {
    console.error("Error generating recommendations:", err);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
