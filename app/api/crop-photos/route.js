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
} from "firebase/firestore";

// Called from the browser after a successful Cloudinary upload —
// saves just the metadata (URL, note, status) to Firestore.
export async function POST(request) {
  try {
    const body = await request.json();
    const { imageUrl, note, status, cropName } = body;

    if (!imageUrl) {
      return NextResponse.json({ error: "imageUrl is required" }, { status: 400 });
    }

    const docRef = await addDoc(collection(db, "cropPhotos"), {
      imageUrl,
      note: note || "",
      status: status || "unassessed", // "healthy" | "mild_concern" | "needs_attention" | "unassessed"
      cropName: cropName || "",
      createdAt: serverTimestamp(),
    });

    return NextResponse.json({ success: true, id: docRef.id });
  } catch (err) {
    console.error("Error saving crop photo:", err);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}

export async function GET() {
  try {
    const q = query(
      collection(db, "cropPhotos"),
      orderBy("createdAt", "desc"),
      limit(20)
    );
    const snapshot = await getDocs(q);
    const photos = snapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
      createdAt: doc.data().createdAt?.toDate?.() || null,
    }));

    return NextResponse.json({ photos });
  } catch (err) {
    console.error("Error fetching crop photos:", err);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
