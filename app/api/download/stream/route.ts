import { exec } from "child_process";
import { promisify } from "util";
import { NextRequest, NextResponse } from "next/server";
import path from "path";

const execPromise = promisify(exec);

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const url = searchParams.get("url");
  const selectedFormatId = searchParams.get("format");
  const isSSE = req.headers.get("accept") === "text/event-stream";

  if (!url) return NextResponse.json({ error: "Missing URL" }, { status: 400 });

  const binaryPath = path.join(process.cwd(), "node_modules", "yt-dlp-exec", "bin", "yt-dlp");

  try {
    // Phase 1: Metadata Extraction
    const { stdout } = await execPromise(`"${binaryPath}" --dump-json "${url}"`, { timeout: 30000 });
    const metadata = JSON.parse(stdout);

    // Refined Filtering: Only keep real media, exclude storyboards/mhtml
    const allFormats = metadata.formats
      .filter((f: any) => (f.vcodec !== "none" || f.acodec !== "none") && !f.url.includes("storyboard"))
      .map((f: any) => ({
        id: f.format_id,
        label: f.vcodec !== "none" ? (f.height ? `${f.height}p` : "Video") : `${Math.round(f.abr || 0)}kbps`,
        ext: f.ext,
        size: f.filesize ? (f.filesize / (1024 * 1024)).toFixed(1) + "MB" : "---",
        url: f.url, // This is the direct source URL we proxy later
        type: f.vcodec !== "none" ? "video" : "audio",
      }));

    // Phase 2: Handle SSE Progress (For the "Initialize" step)
    if (isSSE) {
      const encoder = new TextEncoder();
      return new Response(new ReadableStream({
        async start(controller) {
          const send = (data: object) => controller.enqueue(encoder.encode(`data: ${JSON.stringify(data)}\n\n`));

          send({ progress: 50, statusText: "Establishing secure tunnel..." });

          const selected = allFormats.find((f: any) => f.id === selectedFormatId) || allFormats[0];
          
          // Small delay for UI smoothness
          await new Promise(r => setTimeout(r, 800));

          send({ 
            complete: true, 
            downloadUrl: selected.url, 
            filename: `${metadata.title}.${selected.ext}`,
            progress: 100,
            statusText: "Ready for download."
          });
          controller.close();
        }
      }), {
        headers: {
          "Content-Type": "text/event-stream",
          "Cache-Control": "no-cache, no-transform",
          "Connection": "keep-alive",
        }
      });
    }

    // Phase 3: Standard JSON (For the "Analyze" step)
    return NextResponse.json({
      title: metadata.title,
      thumbnail: metadata.thumbnail,
      formats: {
        video: allFormats.filter((f: any) => f.type === "video").reverse(),
        audio: allFormats.filter((f: any) => f.type === "audio").reverse(),
      }
    });

  } catch (err: any) {
    console.error("Extraction Error:", err.message);
    return NextResponse.json({ error: "Extraction failed" }, { status: 500 });
  }
}