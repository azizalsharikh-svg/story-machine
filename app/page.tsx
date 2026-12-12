"use client";

import { useRef, useState } from "react";

export default function Home() {
  const [spark, setSpark] = useState("");
  const [language, setLanguage] = useState<"arabic" | "english">("arabic");
  const [theme, setTheme] = useState<"general" | "japan">("general");
  const [story, setStory] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [audioLoading, setAudioLoading] = useState(false);
  const [audioUrl, setAudioUrl] = useState("");
  const [recording, setRecording] = useState(false);
  const [imageQuery, setImageQuery] = useState("");
  const [images, setImages] = useState<{ title: string; thumbnail: string; creator: string; license: string; source: string }[]>([]);
  const [imagesLoading, setImagesLoading] = useState(false);
  const [listening, setListening] = useState(false);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  async function generate() {
    setLoading(true);
    setError("");
    setStory("");
    setAudioUrl("");
    try {
      const res = await fetch("/api/story", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ spark, language, theme }),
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

  async function searchImages() {
    if (!imageQuery.trim()) return;
    setImagesLoading(true);
    setImages([]);
    try {
      const res = await fetch(`/api/images?q=${encodeURIComponent(imageQuery.trim())}`);
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "تعذر البحث عن الصور");
      } else {
        setImages(data.images);
      }
    } catch {
      setError("تعذر الاتصال بالخادم");
    } finally {
      setImagesLoading(false);
    }
  }
  async function readAloud() {
    setAudioLoading(true);
    setError("");
    try {
      const res = await fetch("/api/speak", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: story }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.error ?? "تعذر توليد الصوت");
        return;
      }
      const blob = await res.blob();
      setAudioUrl(URL.createObjectURL(blob));
    } catch {
      setError("تعذر الاتصال بالخادم");
    } finally {
      setAudioLoading(false);
    }
  }

  async function toggleRecording() {
    if (recording) {
      recorderRef.current?.stop();
      setRecording(false);
      return;
    }
    setError("");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      chunksRef.current = [];
      recorder.ondataavailable = (e) => chunksRef.current.push(e.data);
      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunksRef.current, { type: "audio/webm" });
        await transcribe(blob);
      };
      recorderRef.current = recorder;
      recorder.start();
      setRecording(true);
    } catch {
      setError("لم أستطع الوصول إلى الميكروفون. اسمح له من المتصفح");
    }
  }

  async function transcribe(blob: Blob) {
    setListening(true);
    try {
      const form = new FormData();
      form.append("audio", blob, "spark.webm");
      form.append("language", language === "arabic" ? "ar" : "en");
      const res = await fetch("/api/transcribe", { method: "POST", body: form });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "تعذر فهم التسجيل");
      } else if (data.text) {
        setSpark(data.text);
      } else {
        setError("لم أسمع شيئًا، جرّب مرة أخرى");
      }
    } catch {
      setError("تعذر الاتصال بالخادم");
    } finally {
      setListening(false);
    }
  }

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-xl flex-col gap-6 bg-[#fff8ea] px-6 py-16 text-[#2a1d00]">
        <div className="flex justify-center gap-3 text-3xl">
          <span className="drift">🏮</span>
          <span className="drift" style={{ animationDelay: "0.6s" }}>⭐</span>
          <span className="drift" style={{ animationDelay: "1.2s" }}>🚄</span>
        </div>      <header className="text-center">
        <h1 className="text-3xl font-semibold text-[#ff5a18]">آلة القصص</h1>
        <p className="mt-2 text-[#7a5a3a]">اكتب فكرة أو قلها بصوتك، وسأكتب لك قصة قصيرة</p>
      </header>

      <section className="flex flex-col gap-4 rounded-2xl bg-[#fffdf7] p-6 shadow-sm">
        <label className="flex flex-col gap-2">
          <span className="text-sm text-[#2a1d00]">فكرتك: شخصية أو مكان أو مزاج أو جملة</span>
          <textarea
            value={spark}
            onChange={(e) => setSpark(e.target.value)}
            rows={3}
            maxLength={300}
            placeholder="مثلاً: سلحفاة تحب القمر"
            className="rounded-xl border border-[#e8dcc8] p-3 focus:border-[#ff5a18] focus:outline-none"
          />
        </label>

        <div className="flex flex-wrap items-center gap-3 text-sm">
          <button
            type="button"
            onClick={toggleRecording}
            disabled={listening}
            className={`rounded-full px-4 py-2 ${recording ? "bg-red-600 text-white" : "bg-[#fdf1dc] text-[#2a1d00]"} disabled:opacity-40`}
          >
            {recording ? "⏹ توقف وأرسل" : listening ? "جاري الاستماع..." : "🎙️ قلها بصوتك"}
          </button>
          <span className="text-[#2a1d00]">اللغة:</span>
          <button
            type="button"
            onClick={() => setLanguage("arabic")}
            className={`rounded-full px-4 py-1 ${language === "arabic" ? "bg-[#ff5a18] text-[#0f0f10]" : "bg-[#fdf1dc] text-[#2a1d00]"}`}
          >
            العربية
          </button>
          <button
            type="button"
            onClick={() => setLanguage("english")}
            className={`rounded-full px-4 py-1 ${language === "english" ? "bg-[#ff5a18] text-[#0f0f10]" : "bg-[#fdf1dc] text-[#2a1d00]"}`}
          >
            English
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-sm">
          <span className="text-[#2a1d00]">الوضع:</span>
          <button
            type="button"
            onClick={() => setTheme("general")}
            className={`rounded-full px-4 py-1 ${theme === "general" ? "bg-[#ff5a18] text-[#0f0f10]" : "bg-[#fdf1dc] text-[#2a1d00]"}`}
          >
            قصة عامة
          </button>
          <button
            type="button"
            onClick={() => setTheme("japan")}
            className={`rounded-full px-4 py-1 ${theme === "japan" ? "bg-[#ff5a18] text-[#0f0f10]" : "bg-[#fdf1dc] text-[#2a1d00]"}`}
          >
            رحلة إلى كوكب اليابان
          </button>
        </div>
        <button
          type="button"
          onClick={generate}
          disabled={loading || !spark.trim()}
          className="rounded-xl bg-[#ff5a18] py-3 text-[#0f0f10] disabled:opacity-40"
        >
          {loading ? "جاري كتابة القصة..." : "اكتب لي قصة"}
        </button>
      </section>

      {error && <p className="text-center text-red-600">{error}</p>}

      {story && (
        <section className="flex flex-col gap-4">
          <article className="whitespace-pre-line rounded-2xl bg-[#fffdf7] p-6 text-lg leading-loose shadow-sm">
            {story}
          </article>
          <button
            type="button"
            onClick={readAloud}
            disabled={audioLoading}
            className="self-center rounded-full bg-[#fdf1dc] text-[#2a1d00] px-5 py-2 text-sm disabled:opacity-40"
          >
            {audioLoading ? "جاري تجهيز الصوت..." : "🔊 اقرأها لي"}
          </button>
          {audioUrl && <audio controls autoPlay src={audioUrl} className="w-full" />}
        </section>
      )}
      <section className="flex flex-col gap-4 rounded-2xl bg-[#fffdf7] p-6 shadow-sm">
        <label className="flex flex-col gap-2">
          <span className="text-sm text-[#2a1d00]">صورة تناسب قصتك: اكتب كلمة مثل "قطار" أو "مصباح"</span>
          <input
            value={imageQuery}
            onChange={(e) => setImageQuery(e.target.value)}
            placeholder="مثلاً: lantern"
            className="rounded-xl border border-[#e8dcc8] bg-transparent p-3 text-[#2a1d00] focus:border-[#ff5a18] focus:outline-none"
          />
        </label>
        <button
          type="button"
          onClick={searchImages}
          disabled={imagesLoading || !imageQuery.trim()}
          className="rounded-xl bg-[#c3f26e] py-2 text-[#1a3018] disabled:opacity-40"
        >
          {imagesLoading ? "جاري البحث..." : "ابحث عن صور"}
        </button>
        {images.length > 0 && (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {images.map((img, i) => (
              <a key={i} href={img.source} target="_blank" rel="noreferrer" className="flex flex-col gap-1 text-xs text-[#2a1d00]">
                <img src={img.thumbnail} alt={img.title} className="h-28 w-full rounded-lg object-cover" />
                <span className="truncate">{img.title}</span>
                <span className="text-[#7a5a3a]">{img.creator} · {img.license.toUpperCase()}</span>
              </a>
            ))}
          </div>
        )}
      </section>    </main>
  );
}
