"use client";

import { useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Camera, X } from "lucide-react";

interface Props {
  farmId: string;
  entity: string;
  value: string | null;
  onChange: (url: string | null) => void;
}

export function PhotoUpload({ farmId, entity, value, onChange }: Props) {
  const [uploading, setUploading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const supabase = createClient();

  async function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    const ext = file.name.split(".").pop() ?? "jpg";
    const path = `${farmId}/${entity}/${crypto.randomUUID()}.${ext}`;
    const { error } = await supabase.storage.from("farm-photos").upload(path, file, { upsert: true });
    if (!error) {
      const { data } = supabase.storage.from("farm-photos").getPublicUrl(path);
      onChange(data.publicUrl);
    }
    setUploading(false);
    e.target.value = "";
  }

  async function remove() {
    if (!value) return;
    const path = value.split("/farm-photos/")[1];
    if (path) await supabase.storage.from("farm-photos").remove([path]);
    onChange(null);
  }

  return (
    <div>
      {value ? (
        <div className="relative rounded-xl overflow-hidden">
          <img src={value} alt="" className="w-full h-48 object-cover" />
          <button
            type="button"
            onClick={remove}
            className="absolute top-2 right-2 w-8 h-8 rounded-full bg-black/50 flex items-center justify-center text-white"
          >
            <X size={16} />
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={uploading}
          className="w-full h-32 rounded-xl border-2 border-dashed border-[#3d4a2a]/25 flex flex-col items-center justify-center gap-2 text-[#3d4a2a]/50 hover:border-[#3d4a2a]/50 hover:text-[#3d4a2a]/70 transition-colors disabled:opacity-50"
        >
          {uploading ? (
            <span className="text-sm">Uploading…</span>
          ) : (
            <>
              <Camera size={24} />
              <span className="text-sm">Add photo</span>
            </>
          )}
        </button>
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
