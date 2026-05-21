"use client";

import { useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Camera, X, AlertCircle } from "lucide-react";

interface Props {
  farmId: string;
  entity: string;
  value: string | null;
  onChange: (url: string | null) => void;
}

export function PhotoUpload({ farmId, entity, value, onChange }: Props) {
  const [uploading, setUploading] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const supabase = createClient();

  const displayUrl = value ?? preview;

  async function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadError(null);

    // Show local preview immediately
    const localUrl = URL.createObjectURL(file);
    setPreview(localUrl);
    setUploading(true);

    const ext = file.name.split(".").pop() ?? "jpg";
    const path = `${farmId}/${entity}/${Date.now()}.${ext}`;

    const { error } = await supabase.storage
      .from("farm-photos")
      .upload(path, file, { upsert: true });

    if (error) {
      setUploadError(`Upload failed: ${error.message}`);
      setPreview(null);
      setUploading(false);
      e.target.value = "";
      return;
    }

    const { data } = supabase.storage.from("farm-photos").getPublicUrl(path);
    onChange(data.publicUrl);
    setPreview(null);
    setUploading(false);
    e.target.value = "";
  }

  async function remove() {
    if (!value) { setPreview(null); return; }
    const path = value.split("/farm-photos/")[1];
    if (path) await supabase.storage.from("farm-photos").remove([path]);
    onChange(null);
    setPreview(null);
  }

  return (
    <div>
      {displayUrl ? (
        <div className="relative rounded-xl overflow-hidden">
          <img src={displayUrl} alt="" className="w-full h-48 object-cover" />
          {uploading && (
            <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
              <span className="text-white text-sm font-medium">Uploading…</span>
            </div>
          )}
          {!uploading && (
            <button
              type="button"
              onClick={remove}
              className="absolute top-2 right-2 w-8 h-8 rounded-full bg-black/50 flex items-center justify-center text-white"
            >
              <X size={16} />
            </button>
          )}
        </div>
      ) : (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={uploading}
          className="w-full h-32 rounded-xl border-2 border-dashed border-[#2F3A28]/25 flex flex-col items-center justify-center gap-2 text-[#2F3A28]/50 hover:border-[#2F3A28]/50 hover:text-[#2F3A28]/70 transition-colors disabled:opacity-50"
        >
          <Camera size={24} />
          <span className="text-sm">Add photo</span>
        </button>
      )}
      {uploadError && (
        <p className="flex items-center gap-1.5 text-xs text-[#A94E2D] mt-2">
          <AlertCircle size={13} /> {uploadError}
        </p>
      )}
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={handleFile}
      />
    </div>
  );
}
