import { NextRequest, NextResponse } from "next/server";

const REPLICATE_TOKEN = process.env.REPLICATE_API_TOKEN;
const REPLICATE_MODEL = process.env.REPLICATE_MODEL || "pika-1-1"; // Placeholder model name

export async function POST(req: NextRequest) {
  try {
    const { prompt } = await req.json();
    if (!prompt || typeof prompt !== "string") {
      return NextResponse.json({ error: "Prompt is required" }, { status: 400 });
    }

    // If no provider configured, return demo mode
    if (!REPLICATE_TOKEN) {
      return NextResponse.json({ demo: true });
    }

    // Create a prediction on Replicate
    const createRes = await fetch("https://api.replicate.com/v1/predictions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Token ${REPLICATE_TOKEN}`,
      },
      body: JSON.stringify({
        version: REPLICATE_MODEL,
        // Some models expect different inputs; adjust via env configuration if needed
        input: {
          prompt,
          fps: 24,
          width: 1280,
          height: 720,
          guidance_scale: 7,
          duration: 5,
        },
        
      }),
    });

    if (!createRes.ok) {
      const err = await createRes.text();
      return NextResponse.json({ error: `Failed to create prediction: ${err}` }, { status: 500 });
    }

    const pred = await createRes.json();

    // Poll until the prediction completes
    let status = pred.status as string;
    let outputUrl: string | null = null;
    const id = pred.id as string;

    const maxWaitMs = 1000 * 60 * 2; // 2 minutes
    const start = Date.now();

    while (status === "starting" || status === "processing" || status === "queued") {
      if (Date.now() - start > maxWaitMs) {
        return NextResponse.json({ error: "Generation timed out" }, { status: 504 });
      }
      await new Promise((r) => setTimeout(r, 3000));
      const getRes = await fetch(`https://api.replicate.com/v1/predictions/${id}`, {
        headers: { Authorization: `Token ${REPLICATE_TOKEN}` },
      });
      if (!getRes.ok) {
        const err = await getRes.text();
        return NextResponse.json({ error: `Polling failed: ${err}` }, { status: 500 });
      }
      const body = await getRes.json();
      status = body.status;
      if (status === "succeeded") {
        const out = body.output;
        // Many video models return a single URL string or array of frames/urls
        if (typeof out === "string") {
          outputUrl = out;
        } else if (Array.isArray(out) && out.length > 0) {
          outputUrl = out[out.length - 1];
        } else if (out && out.video) {
          outputUrl = out.video;
        }
        break;
      }
      if (status === "failed" || status === "canceled") {
        return NextResponse.json({ error: `Generation ${status}` }, { status: 500 });
      }
    }

    if (!outputUrl) {
      return NextResponse.json({ error: "No output URL returned" }, { status: 500 });
    }

    return NextResponse.json({ url: outputUrl });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || "Unknown error" }, { status: 500 });
  }
}
