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
    <main className="mx-auto flex min-h-screen w-full max-w-xl flex-col gap-6 bg-[#1a3018] px-6 py-16 text-[#f3f5ee]">
      <header className="text-center">
        <h1 className="text-3xl font-semibold text-[#c3f26e]">آلة القصص</h1>
        <p className="mt-2 text-[#6f8f6a]">اكتب فكرة أو قلها بصوتك، وسأكتب لك قصة قصيرة</p>
      </header>

      <section className="flex flex-col gap-4 rounded-2xl bg-[#263e22] p-6 shadow-sm">
        <label className="flex flex-col gap-2">
          <span className="text-sm text-[#f3f5ee]">فكرتك: شخصية أو مكان أو مزاج أو جملة</span>
          <textarea
            value={spark}
            onChange={(e) => setSpark(e.target.value)}
            rows={3}
            maxLength={300}
            placeholder="مثلاً: سلحفاة تحب القمر"
            className="rounded-xl border border-[#34502e] p-3 focus:border-[#c3f26e] focus:outline-none"
          />
        </label>

        <div className="flex flex-wrap items-center gap-3 text-sm">
          <button
            type="button"
            onClick={toggleRecording}
            disabled={listening}
            className={`rounded-full px-4 py-2 ${recording ? "bg-red-600 text-white" : "bg-[#34502e] text-[#f3f5ee]"} disabled:opacity-40`}
          >
            {recording ? "⏹ توقف وأرسل" : listening ? "جاري الاستماع..." : "🎙️ قلها بصوتك"}
          </button>
          <span className="text-[#f3f5ee]">اللغة:</span>
          <button
            type="button"
            onClick={() => setLanguage("arabic")}
            className={`rounded-full px-4 py-1 ${language === "arabic" ? "bg-[#c3f26e] text-[#1a3018]" : "bg-[#34502e] text-[#f3f5ee]"}`}
          >
            العربية
          </button>
          <button
            type="button"
            onClick={() => setLanguage("english")}
            className={`rounded-full px-4 py-1 ${language === "english" ? "bg-[#c3f26e] text-[#1a3018]" : "bg-[#34502e] text-[#f3f5ee]"}`}
          >
            English
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-sm">
          <span className="text-[#f3f5ee]">الوضع:</span>
          <button
            type="button"
            onClick={() => setTheme("general")}
            className={`rounded-full px-4 py-1 ${theme === "general" ? "bg-[#c3f26e] text-[#1a3018]" : "bg-[#34502e] text-[#f3f5ee]"}`}
          >
            قصة عامة
          </button>
          <button
            type="button"
            onClick={() => setTheme("japan")}
            className={`rounded-full px-4 py-1 ${theme === "japan" ? "bg-[#c3f26e] text-[#1a3018]" : "bg-[#34502e] text-[#f3f5ee]"}`}
          >
            رحلة إلى كوكب اليابان
          </button>
        </div>
        <button
          type="button"
          onClick={generate}
          disabled={loading || !spark.trim()}
          className="rounded-xl bg-[#c3f26e] py-3 text-[#1a3018] disabled:opacity-40"
        >
          {loading ? "جاري كتابة القصة..." : "اكتب لي قصة"}
        </button>
      </section>

      {error && <p className="text-center text-red-600">{error}</p>}

      {story && (
        <section className="flex flex-col gap-4">
          <article className="whitespace-pre-line rounded-2xl bg-[#263e22] p-6 text-lg leading-loose shadow-sm">
            {story}
          </article>
          <button
            type="button"
            onClick={readAloud}
            disabled={audioLoading}
            className="self-center rounded-full bg-[#34502e] text-[#f3f5ee] px-5 py-2 text-sm disabled:opacity-40"
          >
            {audioLoading ? "جاري تجهيز الصوت..." : "🔊 اقرأها لي"}
          </button>
          {audioUrl && <audio controls autoPlay src={audioUrl} className="w-full" />}
        </section>
      )}
    </main>
  );
}
