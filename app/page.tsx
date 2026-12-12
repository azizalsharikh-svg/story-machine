"use client";

import { useRef, useState } from "react";

const PINK = "#ff6fb5";
const SKY = "#4fc3f7";
const SUNNY = "#ffd23f";
const MINT = "#5ee6a8";
const PURPLE = "#b388ff";
const INK = "#3b2a6b";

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

  const chip = (active: boolean, color: string) =>
    `rounded-full px-5 py-2 font-bold shadow-md transition hover:scale-105 ${
      active ? "text-white ring-4 ring-white" : "bg-white text-[#3b2a6b]"
    }`;

  return (
    <main
      className="mx-auto flex min-h-screen w-full max-w-xl flex-col gap-6 px-5 py-10 text-[#3b2a6b]"
      style={{ background: "linear-gradient(180deg, #d9f3ff 0%, #fff6d6 100%)" }}
    >
      <header className="text-center">
        <div className="flex justify-center gap-3 text-4xl">
          <span className="drift">🏮</span>
          <span className="drift" style={{ animationDelay: "0.6s" }}>⭐</span>
          <span className="drift" style={{ animationDelay: "1.2s" }}>🚀</span>
          <span className="drift" style={{ animationDelay: "1.8s" }}>🐢</span>
        </div>
        <h1 className="mt-3 text-4xl font-extrabold" style={{ color: PINK }}>
          آلة القصص السحرية ✨
        </h1>
        <p className="mt-2 text-lg font-semibold">اكتب فكرة أو قلها بصوتك، وسأحكي لك قصة!</p>
      </header>

      <section className="flex flex-col gap-5 rounded-3xl bg-white p-6 shadow-xl">
        <label className="flex flex-col gap-2">
          <span className="text-lg font-bold">🌟 ما فكرتك؟ شخصية أو مكان أو جملة</span>
          <textarea
            value={spark}
            onChange={(e) => setSpark(e.target.value)}
            rows={3}
            maxLength={300}
            placeholder="مثلاً: سلحفاة تحب القمر 🐢🌙"
            className="rounded-2xl border-4 p-4 text-lg focus:outline-none"
            style={{ borderColor: SKY }}
          />
        </label>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={toggleRecording}
            disabled={listening}
            className={`rounded-full px-5 py-2 font-bold text-white shadow-md disabled:opacity-40 ${recording ? "animate-pulse bg-red-500" : ""}`}
            style={recording ? undefined : { background: PURPLE }}
          >
            {recording ? "⏹ توقف وأرسل" : listening ? "جاري الاستماع..." : "🎙️ قلها بصوتك"}
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <span className="font-bold">اللغة:</span>
          <button type="button" onClick={() => setLanguage("arabic")} className={chip(language === "arabic", SUNNY)} style={language === "arabic" ? { background: MINT, color: INK } : undefined}>
            العربية 🇸🇦
          </button>
          <button type="button" onClick={() => setLanguage("english")} className={chip(language === "english", SUNNY)} style={language === "english" ? { background: MINT, color: INK } : undefined}>
            English 🇬🇧
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <span className="font-bold">نوع القصة:</span>
          <button type="button" onClick={() => setTheme("general")} className={chip(theme === "general", SUNNY)} style={theme === "general" ? { background: SUNNY, color: INK } : undefined}>
            قصة عامة 📖
          </button>
          <button type="button" onClick={() => setTheme("japan")} className={chip(theme === "japan", SUNNY)} style={theme === "japan" ? { background: SUNNY, color: INK } : undefined}>
            رحلة إلى كوكب اليابان 🚀
          </button>
        </div>

        <button
          type="button"
          onClick={generate}
          disabled={loading || !spark.trim()}
          className="rounded-2xl py-4 text-xl font-extrabold text-white shadow-lg transition hover:scale-[1.02] disabled:opacity-40"
          style={{ background: `linear-gradient(90deg, ${PINK}, ${SUNNY})`, color: INK }}
        >
          {loading ? "🪄 جاري كتابة القصة..." : "✨ احكِ لي قصة!"}
        </button>
      </section>

      {error && <p className="rounded-2xl bg-white p-4 text-center font-bold text-red-600 shadow">{error}</p>}

      {story && (
        <section className="flex flex-col gap-4">
          <article className="whitespace-pre-line rounded-3xl bg-white p-6 text-xl leading-loose shadow-xl">
            {story}
          </article>
          <button
            type="button"
            onClick={readAloud}
            disabled={audioLoading}
            className="self-center rounded-full px-6 py-3 font-bold text-white shadow-md disabled:opacity-40"
            style={{ background: MINT, color: INK }}
          >
            {audioLoading ? "🎧 جاري تجهيز الصوت..." : "🔊 اقرأها لي"}
          </button>
          {audioUrl && <audio controls autoPlay src={audioUrl} className="w-full" />}
        </section>
      )}

      <section className="flex flex-col gap-4 rounded-3xl bg-white p-6 shadow-xl">
        <label className="flex flex-col gap-2">
          <span className="text-lg font-bold">🖼️ صورة تناسب قصتك؟ اكتب كلمة مثل "قطار" أو "lantern"</span>
          <input
            value={imageQuery}
            onChange={(e) => setImageQuery(e.target.value)}
            placeholder="مثلاً: lantern 🏮"
            className="rounded-2xl border-4 p-3 text-lg focus:outline-none"
            style={{ borderColor: MINT }}
          />
        </label>
        <button
          type="button"
          onClick={searchImages}
          disabled={imagesLoading || !imageQuery.trim()}
          className="rounded-2xl py-3 font-bold text-white shadow-md disabled:opacity-40"
          style={{ background: SKY }}
        >
          {imagesLoading ? "🔎 جاري البحث..." : "🔎 ابحث عن صور"}
        </button>
        {images.length > 0 && (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {images.map((img, i) => (
              <a key={i} href={img.source} target="_blank" rel="noreferrer" className="flex flex-col gap-1 text-xs font-semibold">
                <img src={img.thumbnail} alt={img.title} className="h-28 w-full rounded-2xl object-cover shadow" />
                <span className="truncate">{img.title}</span>
                <span className="opacity-70">{img.creator} · {img.license.toUpperCase()}</span>
              </a>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
