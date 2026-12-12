import { NextResponse } from "next/server";

function clean(value: string | undefined) {
  return value?.replace(/^﻿/, "").trim() || undefined;
}

export async function POST(request: Request) {
  const apiKey = clean(process.env.GROQ_API_KEY);

  if (!apiKey) {
    return NextResponse.json(
      { error: "مفتاح Groq غير موجود في .env.local" },
      { status: 500 },
    );
  }

  const form = await request.formData().catch(() => null);
  const file = form?.get("audio");

  if (!(file instanceof File) || file.size === 0) {
    return NextResponse.json({ error: "لم يصل أي تسجيل" }, { status: 400 });
  }
  if (file.size > 10 * 1024 * 1024) {
    return NextResponse.json({ error: "التسجيل كبير جدًا" }, { status: 400 });
  }

  const upstream = new FormData();
  upstream.append("file", file, "spark.webm");
  const language = form?.get("language");
  if (language === "ar" || language === "en") {
    upstream.append("language", language);
  }
  upstream.append("model", "whisper-large-v3");
  upstream.append("response_format", "json");

  const response = await fetch(
    "https://api.groq.com/openai/v1/audio/transcriptions",
    {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}` },
      body: upstream,
    },
  );

  if (!response.ok) {
    return NextResponse.json(
      { error: `فشل فهم التسجيل (${response.status})` },
      { status: 502 },
    );
  }

  const data = (await response.json()) as { text?: string };
  return NextResponse.json({ text: data.text?.trim() ?? "" });
}
