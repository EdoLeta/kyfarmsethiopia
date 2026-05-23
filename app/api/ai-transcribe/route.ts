import { createClient } from "@/lib/supabase/server";
import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (user.is_anonymous) return NextResponse.json({ error: "signin_required" }, { status: 403 });

  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) return NextResponse.json({ error: "not_configured" }, { status: 503 });

  const formData = await req.formData();
  const audio = formData.get("audio") as File | null;
  if (!audio) return NextResponse.json({ error: "No audio file" }, { status: 400 });

  // Derive the correct file extension from the actual MIME type so Whisper
  // knows the format. Safari records as audio/mp4 → send as .m4a (Whisper accepts it).
  const ext = audio.type.includes("mp4") ? "m4a" : "webm";
  const lang = formData.get("lang") as string | null;

  const whisperForm = new FormData();
  whisperForm.append("file", audio, `recording.${ext}`);
  whisperForm.append("model", "whisper-1");
  // Explicit language hint dramatically improves Amharic accuracy.
  // Without it, Whisper often misidentifies Amharic as another Semitic language.
  if (lang) whisperForm.append("language", lang);

  const res = await fetch("https://api.openai.com/v1/audio/transcriptions", {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}` },
    body: whisperForm,
  });

  if (!res.ok) {
    const err = await res.text();
    return NextResponse.json({ error: "transcription_error", detail: err }, { status: 502 });
  }

  const data = await res.json();
  return NextResponse.json({ text: data.text as string });
}
