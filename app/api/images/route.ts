import { NextResponse } from "next/server";

// Free, openly licensed images from Openverse (no paid key needed).
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const q = (searchParams.get("q") ?? "").trim();

  if (!q) {
    return NextResponse.json({ error: "اكتب كلمة للبحث عن صورة" }, { status: 400 });
  }
  if (q.length > 80) {
    return NextResponse.json({ error: "الكلمة طويلة جدًا" }, { status: 400 });
  }

  const url = new URL("https://api.openverse.org/v1/images/");
  url.searchParams.set("q", q);
  url.searchParams.set("page_size", "6");
  url.searchParams.set("license_type", "commercial");

  const response = await fetch(url, { headers: { Accept: "application/json" } });
  if (!response.ok) {
    return NextResponse.json(
      { error: `تعذر البحث عن الصور (${response.status})` },
      { status: 502 },
    );
  }

  const data = (await response.json()) as {
    results?: {
      title?: string;
      thumbnail?: string;
      url?: string;
      creator?: string;
      license?: string;
      foreign_landing_url?: string;
    }[];
  };

  const images = (data.results ?? [])
    .filter((item) => item.thumbnail)
    .map((item) => ({
      title: item.title ?? "صورة",
      thumbnail: item.thumbnail,
      creator: item.creator ?? "",
      license: item.license ?? "",
      source: item.foreign_landing_url ?? item.url ?? "",
    }));

  return NextResponse.json({ images });
}
