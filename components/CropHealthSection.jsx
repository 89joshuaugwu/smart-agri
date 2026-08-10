"use client";

import { useEffect, useState } from "react";
import { uploadToCloudinary } from "@/lib/cloudinary";

const STATUS_OPTIONS = [
  { value: "healthy", label: "Healthy", color: "bg-green-50 text-green-700" },
  { value: "mild_concern", label: "Mild Concern", color: "bg-amber-50 text-amber-700" },
  { value: "needs_attention", label: "Needs Attention", color: "bg-red-50 text-red-700" },
];

export default function CropHealthSection() {
  const [photos, setPhotos] = useState([]);
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [cropName, setCropName] = useState("");
  const [status, setStatus] = useState("healthy");
  const [note, setNote] = useState("");
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");

  async function loadPhotos() {
    try {
      const res = await fetch("/api/crop-photos").then((r) => r.json());
      setPhotos(res.photos || []);
    } catch (err) {
      console.error(err);
    }
  }

  useEffect(() => {
    loadPhotos();
  }, []);

  function handleFileChange(e) {
    const selected = e.target.files?.[0];
    if (!selected) return;
    setFile(selected);
    setPreview(URL.createObjectURL(selected));
    setError("");
  }

  async function handleUpload() {
    if (!file) return;
    setUploading(true);
    setError("");
    try {
      const uploaded = await uploadToCloudinary(file);
      await fetch("/api/crop-photos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          imageUrl: uploaded.url,
          cropName,
          status,
          note,
        }),
      });

      // Reset form
      setFile(null);
      setPreview(null);
      setCropName("");
      setNote("");
      setStatus("healthy");
      await loadPhotos();
    } catch (err) {
      console.error(err);
      setError(err.message || "Upload failed");
    } finally {
      setUploading(false);
    }
  }

  async function handleDeletePhoto(id) {
    if (!confirm("Delete this photo?")) return;
    try {
      await fetch(`/api/crop-photos?id=${id}`, { method: "DELETE" });
      setPhotos((prev) => prev.filter((p) => p.id !== id));
    } catch (err) {
      console.error(err);
    }
  }

  return (
    <section className="bg-white rounded-xl shadow p-4 space-y-4">
      <h2 className="font-semibold">Crop Health Photos</h2>

      {/* Upload form */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-2">
          <input
            type="file"
            accept="image/*"
            onChange={handleFileChange}
            className="text-sm"
          />
          {preview && (
            <img
              src={preview}
              alt="Preview"
              className="w-full h-40 object-cover rounded-lg border"
            />
          )}
        </div>

        <div className="space-y-2">
          <input
            type="text"
            placeholder="Crop name (e.g. Maize, Cassava)"
            value={cropName}
            onChange={(e) => setCropName(e.target.value)}
            className="w-full text-sm border rounded-lg px-3 py-2"
          />

          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="w-full text-sm border rounded-lg px-3 py-2"
          >
            {STATUS_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>

          <textarea
            placeholder="Notes (e.g. yellowing leaves on lower stems)"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            className="w-full text-sm border rounded-lg px-3 py-2"
            rows={2}
          />

          <button
            onClick={handleUpload}
            disabled={!file || uploading}
            className="w-full bg-green-700 text-white text-sm font-medium rounded-lg py-2 disabled:opacity-50"
          >
            {uploading ? "Uploading..." : "Upload Photo"}
          </button>

          {error && <p className="text-xs text-red-600">{error}</p>}
        </div>
      </div>

      {/* Gallery */}
      <div>
        <h3 className="text-sm font-medium text-slate-500 mb-2">Recent Uploads</h3>
        {photos.length === 0 ? (
          <p className="text-sm text-slate-400">No crop photos uploaded yet.</p>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {photos.map((photo) => {
              const statusInfo =
                STATUS_OPTIONS.find((s) => s.value === photo.status) || {
                  label: photo.status,
                  color: "bg-slate-50 text-slate-600",
                };
              return (
                <div key={photo.id} className="border rounded-lg overflow-hidden relative group">
                  <button
                    onClick={() => handleDeletePhoto(photo.id)}
                    className="absolute top-1 right-1 bg-white/90 text-red-600 text-[10px] rounded px-1.5 py-0.5 opacity-0 group-hover:opacity-100 transition-opacity"
                    title="Delete photo"
                  >
                    Delete
                  </button>
                  <img
                    src={photo.imageUrl}
                    alt={photo.cropName || "Crop photo"}
                    className="w-full h-24 object-cover"
                  />
                  <div className="p-2 space-y-1">
                    <p className="text-xs font-medium truncate">
                      {photo.cropName || "Unnamed crop"}
                    </p>
                    <span className={`text-[10px] px-2 py-0.5 rounded-full ${statusInfo.color}`}>
                      {statusInfo.label}
                    </span>
                    {photo.note && (
                      <p className="text-[11px] text-slate-500 line-clamp-2">{photo.note}</p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
