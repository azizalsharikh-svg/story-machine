import { NextResponse } from "next/server";

const SYSTEM_PROMPT = `You are a gentle storyteller for children.
Write ONE short, complete story based on the child's spark.
Rules:
- Length: about 100 to 150 words.
- Safe, kind, and warm. No violence, no scary content.
- Simple language a young reader can follow.
- Clear beginning, middle, and a happy ending.
- Plain prose only: no titles, no lists, no markdown, no questions to the reader.`;

const JAPAN_THEME = `
Setting: the story takes place on a gentle planet inspired by Japan.
Include soft details such as pink blossom trees, floating paper lanterns, calm gardens, and friendly light trains.
Keep the characters kind and the tone cozy.`;

export async function POST(request: Request) {
  // Strip hidden BOM characters that can sneak in when env values are copied.
  const clean = (value: string | undefined) =>
    value?.replace(/^﻿/, "").trim() || undefined;
  const apiKey = clean(process.env.OPENROUTER_API_KEY);
  const model = clean(process.env.OPENROUTER_MODEL);

  if (!apiKey || !model) {
    return NextResponse.json(
      { error: "مفتاح OpenRouter أو اسم النموذج غير موجود في .env.local" },
      { status: 500 },
    );
  }

  const body = (await request.json().catch(() => null)) as {
    spark?: unknown;
    language?: unknown;
    theme?: unknown;
  } | null;

  const spark = typeof body?.spark === "string" ? body.spark.trim() : "";
  const language = body?.language === "english" ? "English" : "Arabic";
  const theme = body?.theme === "japan" ? "japan" : "general";

  if (!spark) {
    return NextResponse.json({ error: "اكتب فكرة قبل توليد القصة" }, { status: 400 });
  }
  if (spark.length > 300) {
    return NextResponse.json({ error: "الفكرة طويلة جدًا، اختصرها" }, { status: 400 });
  }

  const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model,
      messages: [
        { role: "system", content: theme === "japan" ? SYSTEM_PROMPT + JAPAN_THEME : SYSTEM_PROMPT },
        {
          role: "user",
          content: `Write the story in ${language}. The child's spark: ${spark}`,
        },
      ],
    }),
  });

  if (!response.ok) {
    return NextResponse.json(
      { error: `فشل الاتصال بالنموذج (${response.status})` },
      { status: 502 },
    );
  }

  const data = (await response.json()) as {
    choices?: { message?: { content?: string } }[];
  };
  const story = data.choices?.[0]?.message?.content?.trim();

  if (!story) {
    return NextResponse.json({ error: "لم يرجع النموذج قصة، جرّب مرة أخرى" }, { status: 502 });
  }

  return NextResponse.json({ story });
}
