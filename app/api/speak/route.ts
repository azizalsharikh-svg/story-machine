import { NextResponse } from "next/server";

// Default ElevenLabs premade voice that works on the free plan; override with ELEVENLABS_VOICE_ID.
const DEFAULT_VOICE_ID = "pNInz6obpgDQGcFmaJgB";

function clean(value: string | undefined) {
  return value?.replace(/^﻿/, "").trim() || undefined;
}

export async function POST(request: Request) {
  const apiKey = clean(process.env.ELEVENLABS_API_KEY);
  const voiceId = clean(process.env.ELEVENLABS_VOICE_ID) ?? DEFAULT_VOICE_ID;

  if (!apiKey) {
    return NextResponse.json(
      { error: "مفتاح ElevenLabs غير موجود في .env.local" },
      { status: 500 },
    );
  }

  const body = (await request.json().catch(() => null)) as { text?: unknown } | null;
  const text = typeof body?.text === "string" ? body.text.trim() : "";

  if (!text) {
    return NextResponse.json({ error: "لا يوجد نص لقراءته" }, { status: 400 });
  }
  if (text.length > 2000) {
    return NextResponse.json({ error: "القصة طويلة جدًا للقراءة" }, { status: 400 });
  }

  const response = await fetch(
    `https://api.elevenlabs.io/v1/text-to-speech/${voiceId}`,
    {
      method: "POST",
      headers: {
        "xi-api-key": apiKey,
        "Content-Type": "application/json",
        Accept: "audio/mpeg",
      },
      body: JSON.stringify({
        text,
        model_id: "eleven_multilingual_v2",
      }),
    },
  );

  if (!response.ok) {
    return NextResponse.json(
      { error: `فشل توليد الصوت (${response.status})` },
      { status: 502 },
    );
  }

  const audio = await response.arrayBuffer();
  return new Response(audio, {
    headers: { "Content-Type": "audio/mpeg" },
  });
}
