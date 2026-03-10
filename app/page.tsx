"use client";
import { useState, useRef } from "react";
import { ProcessingOverlay } from "./client-engine/components/Overlay";
import {
  Download,
  Video,
  Music,
  FileText,
  Settings2,
  Sliders,
  Check,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

export default function Home() {
  const [url, setUrl] = useState("");
  const [activeTab, setActiveTab] = useState<"video" | "audio" | "pdf">("video");
  const [selectedFormat, setSelectedFormat] = useState("mp4-1080");
  const [metadata, setMetadata] = useState<any>(null);
  const [processState, setProcessState] = useState({
    status: "idle",
    progress: 0,
    message: "Initializing connection...",
  });

  const eventSourceRef = useRef<EventSource | null>(null);

  // 1. PHASE 1: Analyze the URL to populate the format list
  const analyzeUrl = async () => {
    if (!url) return;
    setProcessState({ status: "processing", progress: 10, message: "Analyzing media sources..." });

    try {
      const res = await fetch(`/api/download/stream?url=${encodeURIComponent(url)}`);
      const data = await res.json();
      if (data.error) throw new Error(data.error);

      setMetadata(data);
      
      // Auto-select first available format based on active tab
      const currentFormats = data.formats[activeTab] || [];
      if (currentFormats.length > 0) {
        setSelectedFormat(currentFormats[0].id);
      }
      
      setProcessState({ status: "idle", progress: 0, message: "" });
    } catch (err) {
      setProcessState({ status: "error", progress: 0, message: "Analysis failed. Check link permissions." });
    }
  };

  // 2. PHASE 2: Initialize SSE Stream -> Trigger Proxy Download
  const startDownload = async () => {
    if (!url || !selectedFormat) return;

    if (eventSourceRef.current) {
      eventSourceRef.current.close();
    }

    setProcessState({
      status: "processing",
      progress: 20,
      message: "Warming up engines...",
    });

    const eventSource = new EventSource(
      `/api/download/stream?url=${encodeURIComponent(url)}&format=${selectedFormat}`
    );
    eventSourceRef.current = eventSource;

    eventSource.onmessage = (event) => {
      const data = JSON.parse(event.data);

      if (data.progress !== undefined) {
        setProcessState((prev) => ({
          ...prev,
          progress: data.progress,
          message: data.statusText || prev.message,
        }));
      }

      if (data.complete && data.downloadUrl) {
        setProcessState({
          status: "completed",
          progress: 100,
          message: "Security check passed. Starting download...",
        });

        // Trigger the Proxy Tunnel with robust URL encoding
        const proxyUrl = `/api/download/proxy?url=${encodeURIComponent(data.downloadUrl)}&filename=${encodeURIComponent(data.filename)}`;

        const link = document.createElement("a");
        link.href = proxyUrl;
        link.setAttribute("download", data.filename || "download.mp4");
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);

        eventSource.close();
        setTimeout(() => setProcessState({ status: "idle", progress: 0, message: "" }), 4000);
      }
    };

    eventSource.onerror = () => {
      setProcessState({
        status: "error",
        progress: 0,
        message: "Platform connection lost. The link might be restricted.",
      });
      eventSource.close();
    };
  };

  // Static Fallbacks for PDF or non-analyzed state
  const staticFormats = {
    video: [
      { id: "mp4-1080", label: "1080p Full HD", ext: "MP4", size: "85MB" },
      { id: "mp4-720", label: "720p HD", ext: "MP4", size: "45MB" },
    ],
    audio: [
      { id: "mp3-320", label: "High Quality", ext: "MP3", size: "12MB" },
      { id: "m4a-aac", label: "AAC Optimized", ext: "M4A", size: "9MB" },
    ],
    pdf: [
      { id: "pdf-standard", label: "Standard Document", ext: "PDF", size: "Var" },
      { id: "pdf-ocr", label: "Searchable (OCR)", ext: "PDF", size: "Var" },
    ],
  };

  return (
    <main className="min-h-screen bg-[#050505] text-slate-200 font-sans selection:bg-brand-primary/30">
      <nav className="border-b border-white/5 bg-black/20 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="font-display text-xl font-bold flex items-center gap-2">
            <div className="w-8 h-8 bg-brand-primary rounded-lg flex items-center justify-center">
              <Download className="w-5 h-5 text-black" />
            </div>
            MediaCloud <span className="text-xs font-mono text-brand-primary px-2 py-0.5 bg-brand-primary/10 rounded ml-2">PRO</span>
          </div>
        </div>
      </nav>

      <div className="max-w-5xl mx-auto px-6 py-12 lg:py-20">
        <section className="text-center mb-16">
          <h2 className="text-4xl md:text-5xl font-bold mb-6 text-white tracking-tight">
            Extract Media <span className="text-slate-500">with Precision.</span>
          </h2>

          <div className="relative max-w-3xl mx-auto group">
            <div className="absolute -inset-1 bg-linear-to-r from-brand-primary to-accent rounded-2xl blur opacity-25 group-focus-within:opacity-50 transition duration-1000"></div>
            <div className="relative flex items-center bg-[#0f1115] border border-white/10 rounded-2xl p-2 shadow-2xl">
              <input
                type="text"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="Paste link: YouTube, Instagram, Direct PDF..."
                className="flex-1 bg-transparent px-6 py-4 outline-none text-lg text-white placeholder:text-slate-600"
              />
              <button
                onClick={analyzeUrl}
                className="bg-white text-black px-8 py-4 rounded-xl font-bold hover:bg-brand-primary transition-all active:scale-95"
              >
                Analyze
              </button>
            </div>
          </div>
        </section>

        <div className="grid lg:grid-cols-4 gap-8">
          <aside className="space-y-6">
            <div>
              <label className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-4 block">Media Type</label>
              <div className="space-y-2">
                <FilterButton active={activeTab === "video"} onClick={() => setActiveTab("video")} icon={<Video size={18} />} label="Video" />
                <FilterButton active={activeTab === "audio"} onClick={() => setActiveTab("audio")} icon={<Music size={18} />} label="Audio" />
                <FilterButton active={activeTab === "pdf"} onClick={() => setActiveTab("pdf")} icon={<FileText size={18} />} label="PDF" />
              </div>
            </div>
          </aside>

          <div className="lg:col-span-3 space-y-4">
            <h3 className="text-lg font-semibold flex items-center gap-2">
              <Sliders className="w-4 h-4 text-brand-primary" /> Available Formats
            </h3>

            <div className="grid gap-3">
              <AnimatePresence mode="popLayout">
                {(metadata?.formats?.[activeTab] || staticFormats[activeTab]).map((format: any) => (
                  <motion.div
                    key={format.id}
                    layout
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    onClick={() => setSelectedFormat(format.id)}
                    className={`relative group cursor-pointer flex items-center justify-between p-5 rounded-2xl border transition-all duration-300
                      ${selectedFormat === format.id 
                        ? "bg-brand-primary/10 border-brand-primary/50 ring-1 ring-brand-primary/50" 
                        : "bg-white/2 border-white/5 hover:border-white/20"}`}
                  >
                    <div className="flex items-center gap-4">
                      <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${selectedFormat === format.id ? "bg-brand-primary text-black" : "bg-white/5 text-slate-400"}`}>
                        {activeTab === "video" ? <Video size={20} /> : <Music size={20} />}
                      </div>
                      <div>
                        <p className="font-semibold text-white">{format.label}</p>
                        <p className="text-xs text-slate-500">{format.ext.toUpperCase()} • {format.size}</p>
                      </div>
                    </div>
                    {selectedFormat === format.id && <Check className="text-brand-primary w-5 h-5" />}
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>

            <ProcessingOverlay
              status={processState.status as any}
              progress={processState.progress}
              message={processState.message}
            />

            <button
              onClick={startDownload}
              disabled={!url || !metadata || processState.status === "processing"}
              className="w-full lg:w-[45%] mt-6 bg-green-700 disabled:bg-zinc-800 disabled:text-zinc-500 py-5 rounded-2xl font-bold text-zinc-300 text-lg hover:brightness-110 transition-all"
            >
              {processState.status === "processing" ? "Processing..." : "Initialize Secure Download"}
            </button>
          </div>
        </div>
      </div>
    </main>
  );
}

function FilterButton({ active, onClick, icon, label }: any) {
  return (
    <button
      onClick={onClick}
      className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl font-medium transition-all ${
        active ? "bg-white text-black shadow-lg" : "text-slate-400 hover:text-white hover:bg-white/5"
      }`}
    >
      {icon} {label}
    </button>
  );
}