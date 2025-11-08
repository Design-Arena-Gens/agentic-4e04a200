"use client";
import { useState, useRef, useEffect } from "react";

export default function HomePage() {
  const [prompt, setPrompt] = useState(
    "Cinematic, ultra?realistic movie shot: Spider?Man sprinting and web?swinging through a dusk city, chasing a terrifying monster along skyscrapers; dynamic camera, motion blur, shallow depth of field, anamorphic bokeh, volumetric lighting, film grain, pro VFX, 4K"
  );
  const [status, setStatus] = useState<string>("");
  const [videoUrl, setVideoUrl] = useState<string>("");
  const [isLoading, setIsLoading] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    if (videoRef.current && videoUrl) {
      videoRef.current.load();
    }
  }, [videoUrl]);

  async function onGenerate(e: React.FormEvent) {
    e.preventDefault();
    setIsLoading(true);
    setStatus("Requesting generation?");
    setVideoUrl("");
    try {
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt }),
      });
      if (!res.ok) {
        const text = await res.text();
        throw new Error(text || `Request failed: ${res.status}`);
      }
      const data = await res.json();
      if (data.demo) {
        setStatus("Demo mode active ? showing placeholder animation.");
        // Build a quick placeholder animation using a data URL GIF/WebM.
        const url = await buildPlaceholderVideo();
        setVideoUrl(url);
        return;
      }
      setStatus("Rendering complete ? loading video?");
      setVideoUrl(data.url);
    } catch (err: any) {
      console.error(err);
      setStatus(
        "Generation failed. Demo mode will render a temporary placeholder clip."
      );
      const url = await buildPlaceholderVideo();
      setVideoUrl(url);
    } finally {
      setIsLoading(false);
    }
  }

  async function buildPlaceholderVideo(): Promise<string> {
    // Fallback: create a short WebM clip via Canvas + WebCodecs/MediaRecorder if available
    // If not supported, return a static MP4 placeholder hosted on a CDN
    if (typeof window === "undefined") return "";

    const canvas = document.createElement("canvas");
    canvas.width = 896;
    canvas.height = 512;
    const ctx = canvas.getContext("2d")!;

    const stream = (canvas as HTMLCanvasElement).captureStream(30);
    const recorder = new MediaRecorder(stream, { mimeType: "video/webm;codecs=vp9" });

    const chunks: BlobPart[] = [];
    recorder.ondataavailable = (e) => {
      if (e.data && e.data.size > 0) chunks.push(e.data);
    };

    const durationMs = 3500;
    let start = 0;
    let rafId = 0;

    function draw(t: number) {
      if (!start) start = t;
      const elapsed = t - start;
      const p = Math.min(1, elapsed / durationMs);

      // Gradient sky
      const grd = ctx.createLinearGradient(0, 0, 0, canvas.height);
      grd.addColorStop(0, "#0b1020");
      grd.addColorStop(1, "#1a2a6c");
      ctx.fillStyle = grd as any;
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // City silhouettes
      ctx.fillStyle = "#0a0a14";
      for (let i = 0; i < 20; i++) {
        const w = 40 + (i * 37) % 90;
        const h = 120 + ((i * 53) % 280);
        const x = (i * 97) % canvas.width;
        const y = canvas.height - h;
        ctx.fillRect(x, y, w, h);
      }

      // "Hero" moving with easing
      const heroX = 60 + p * (canvas.width - 120);
      const heroY = canvas.height - 260 - Math.sin(p * Math.PI * 4) * 60;

      // Motion blur trail
      for (let i = 0; i < 8; i++) {
        const alpha = 0.1 * (1 - i / 8);
        ctx.fillStyle = `rgba(220,30,30,${alpha})`;
        ctx.beginPath();
        ctx.ellipse(heroX - i * 10, heroY + i * 2, 26, 20, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // Monster
      const monsterX = heroX - 140;
      const monsterY = canvas.height - 240 + Math.sin(p * Math.PI * 6) * 18;
      ctx.fillStyle = "#0cf";
      ctx.beginPath();
      ctx.ellipse(monsterX, monsterY, 36, 26, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#fff";
      ctx.fillRect(monsterX + 10, monsterY - 4, 8, 4);

      // Web line
      ctx.strokeStyle = "#ddd";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(heroX, heroY);
      ctx.lineTo(heroX - 60, heroY - 120);
      ctx.stroke();

      if (elapsed < durationMs) {
        rafId = requestAnimationFrame(draw);
      } else {
        recorder.stop();
      }
    }

    const blobPromise = new Promise<string>((resolve) => {
      recorder.onstop = () => {
        const blob = new Blob(chunks, { type: "video/webm" });
        const url = URL.createObjectURL(blob);
        resolve(url);
        cancelAnimationFrame(rafId);
      };
    });

    recorder.start();
    requestAnimationFrame(draw);

    return blobPromise;
  }

  return (
    <main className="container">
      <header className="header">
        <h1>Agentic Cinematic Video</h1>
        <p>Create an ultra?realistic chase clip in one click.</p>
      </header>

      <form onSubmit={onGenerate} className="panel">
        <label htmlFor="prompt">Prompt</label>
        <textarea
          id="prompt"
          rows={4}
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
        />
        <button disabled={isLoading} type="submit">
          {isLoading ? "Generating?" : "Generate Video"}
        </button>
        {status && <p className="status">{status}</p>}
      </form>

      {videoUrl && (
        <section className="player">
          <video ref={videoRef} controls playsInline src={videoUrl} />
        </section>
      )}

      <footer className="footer">
        <small>Tip: Add camera notes like ?handheld, 50mm, film grain?.</small>
      </footer>
    </main>
  );
}
