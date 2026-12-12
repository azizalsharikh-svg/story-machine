"use client";

import { useState } from "react";

export default function Home() {
  const [spark, setSpark] = useState("");
  const [language, setLanguage] = useState<"arabic" | "english">("arabic");
  const [story, setStory] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function generate() {
    setLoading(true);
    setError("");
    setStory("");
    try {
      const res = await fetch("/api/story", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ spark, language }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "حدث خطأ");
      } else {
        setStory(data.story);
      }
    } catch {
      setError("تعذر الاتصال بالخادم");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-xl flex-col gap-6 bg-stone-50 px-6 py-16 text-stone-800">
      <header className="text-center">
        <h1 className="text-3xl font-semibold">آلة القصص</h1>
        <p className="mt-2 text-stone-500">اكتب فكرة، وسأكتب لك قصة قصيرة</p>
      </header>

      <section className="flex flex-col gap-4 rounded-2xl bg-white p-6 shadow-sm">
        <label className="flex flex-col gap-2">
          <span className="text-sm text-stone-600">فكرتك: شخصية أو مكان أو مزاج أو جملة</span>
          <textarea
            value={spark}
            onChange={(e) => setSpark(e.target.value)}
            rows={3}
            maxLength={300}
            placeholder="مثلاً: سلحفاة تحب القمر"
            className="rounded-xl border border-stone-200 p-3 focus:border-stone-400 focus:outline-none"
          />
        </label>

        <div className="flex items-center gap-3 text-sm">
          <span className="text-stone-600">اللغة:</span>
          <button
            type="button"
            onClick={() => setLanguage("arabic")}
            className={`rounded-full px-4 py-1 ${language === "arabic" ? "bg-stone-800 text-white" : "bg-stone-100"}`}
          >
            العربية
          </button>
          <button
            type="button"
            onClick={() => setLanguage("english")}
            className={`rounded-full px-4 py-1 ${language === "english" ? "bg-stone-800 text-white" : "bg-stone-100"}`}
          >
            English
          </button>
        </div>

        <button
          type="button"
          onClick={generate}
          disabled={loading || !spark.trim()}
          className="rounded-xl bg-stone-800 py-3 text-white disabled:opacity-40"
        >
          {loading ? "جاري كتابة القصة..." : "اكتب لي قصة"}
        </button>
      </section>

      {error && <p className="text-center text-red-600">{error}</p>}

      {story && (
        <article className="whitespace-pre-line rounded-2xl bg-white p-6 text-lg leading-loose shadow-sm">
          {story}
        </article>
      )}
    </main>
  );
}
