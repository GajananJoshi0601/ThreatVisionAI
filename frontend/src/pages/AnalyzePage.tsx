import { useState, useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import UploadCard from "../components/common/UploadCard";
import ConsequenceGraph from "../components/report/ConsequenceGraph";
import RiskMeter from "../components/report/RiskMeter";
import MetadataExposer from "../components/report/MetadataExposer";
import ViewFullReport from "../components/report/ViewFullReport";
import FullReportModal from "../components/report/FullReportModal";
import FileInfoCard from "../components/report/FileInfoCard";
import PageMeta from "../components/common/PageMeta";
import { CheckCircleIcon, BoltIcon, CloseIcon, LinkIcon } from "../icons";

/* 🔥 HIGH-FIDELITY THEME-MATCHED SCANNING ANIMATION */
const ScanningOverlay = ({ isUrl = false }) => {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.98 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 1.02 }}
      className="flex flex-col items-center justify-center p-12 bg-white rounded-2xl border border-gray-200 shadow-sm
                 dark:border-gray-800 dark:bg-white/[0.03] min-h-[480px] relative overflow-hidden"
    >
      <div className="absolute inset-0 pointer-events-none opacity-[0.03] dark:opacity-[0.07]">
         <div className="absolute top-0 left-0 w-full h-full bg-[radial-gradient(circle_at_50%_50%,#465FFF_0%,transparent_70%)] animate-pulse"></div>
      </div>

      <div className="relative z-20 flex flex-col items-center">
        <div className="relative mb-10">
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ duration: 12, repeat: Infinity, ease: "linear" }}
            className="w-44 h-44 border border-dashed border-brand-500/30 rounded-full"
          />
          <motion.div
            animate={{ rotate: -360 }}
            transition={{ duration: 8, repeat: Infinity, ease: "linear" }}
            className="absolute inset-0 w-36 h-36 m-auto border border-brand-500/10 rounded-full border-t-brand-500/40 border-b-brand-500/40"
          />
          <div className="absolute inset-0 flex items-center justify-center">
            <motion.div
              animate={{
                scale: [1, 1.08, 1],
                boxShadow: ["0 0 0px #465FFF", "0 0 20px rgba(70, 95, 255, 0.2)", "0 0 0px #465FFF"]
              }}
              transition={{ duration: 2, repeat: Infinity }}
              className="p-6 rounded-full bg-brand-50 dark:bg-brand-500/10 text-brand-500 shadow-theme-md z-30"
            >
              {isUrl ? <LinkIcon className="w-12 h-12" /> : <CheckCircleIcon className="w-12 h-12" />}
            </motion.div>
          </div>
          <motion.div
            animate={{ top: ["0%", "100%", "0%"] }}
            transition={{ duration: 3.5, repeat: Infinity, ease: "easeInOut" }}
            className="absolute left-0 w-full h-px bg-brand-500/60 blur-[1px] z-40"
          />
        </div>

        <div className="text-center space-y-3">
          <h3 className="text-xl font-bold text-gray-800 dark:text-white font-outfit uppercase tracking-tight">
            {isUrl ? "Analyzing Digital Link" : "Unveiling Hidden Threats"}
          </h3>
          <p className="text-sm text-gray-500 dark:text-gray-400 font-outfit max-w-[320px] leading-relaxed">
            {isUrl
              ? "Scanning for phishing, redirects, and malicious intent across global security databases."
              : "Our multi-modal AI engine is performing a deep scan for PII, metadata, and security vulnerabilities."}
          </p>
        </div>

        <div className="mt-12 flex flex-wrap justify-center gap-4">
          {(isUrl ? ["Redirect Trace", "VT Database", "Domain Audit"] : ["Neural Vision", "OCR Analysis", "Risk Logic"]).map((text, i) => (
            <motion.div
              key={text}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.4 }}
              className="px-4 py-2 rounded-xl bg-gray-50 dark:bg-white/[0.05] border border-gray-100 dark:border-gray-800 flex items-center gap-3"
            >
              <div className="relative">
                <div className="w-2 h-2 rounded-full bg-brand-500" />
                <motion.div
                  animate={{ scale: [1, 2, 1], opacity: [0.5, 0, 0.5] }}
                  transition={{ duration: 2, repeat: Infinity }}
                  className="absolute inset-0 bg-brand-500 rounded-full"
                />
              </div>
              <span className="text-[11px] font-bold uppercase tracking-widest text-gray-600 dark:text-gray-300 font-outfit">
                {text}
              </span>
            </motion.div>
          ))}
        </div>
      </div>
    </motion.div>
  );
};

/* 🔥 RISK EXTRACTOR */
function extractRisk(analysis: any) {
  if (!analysis?.risk_score) return null;
  const rawScore = Number(analysis.risk_score.score);
  return {
    score: Number.isFinite(rawScore) ? rawScore : 0,
    level: analysis.risk_score.level || "LOW",
    reasons: [],
  };
}

export default function AnalyzePage() {
  const location = useLocation();
  const navigate = useNavigate();
  const [file, setFile] = useState<File | null>(null);
  const [url, setUrl] = useState("");
  const [caption, setCaption] = useState("");
  const [loading, setLoading] = useState(false);
  const [isUrlAnalysis, setIsUrlAnalysis] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  const [showReport, setShowReport] = useState(false);
  const [showFullscreenGraph, setShowFullscreenGraph] = useState(false);

  const isHistoryView = !!location.state?.result;

  useEffect(() => {
    if (location.state?.result) {
      setResult(location.state.result);
    }
  }, [location]);

  const handleAnalyze = async () => {
    if (!file) return;
    setLoading(true);
    setIsUrlAnalysis(false);
    setError(null);
    setResult(null);

    const token = localStorage.getItem("access_token");
    const formData = new FormData();
    formData.append("file", file);
    if (caption.trim()) formData.append("caption", caption);

    try {
      const res = await fetch("http://127.0.0.1:8000/api/analyze/", {
        method: "POST",
        headers: { ...(token ? { "Authorization": `Bearer ${token}` } : {}) },
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Analysis failed");
      await new Promise(r => setTimeout(r, 3500));
      setResult(data);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleAnalyzeUrl = async () => {
    if (!url.trim()) return;
    setLoading(true);
    setIsUrlAnalysis(true);
    setError(null);
    setResult(null);

    const token = localStorage.getItem("access_token");

    try {
      const res = await fetch("http://127.0.0.1:8000/api/analyze-url/", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { "Authorization": `Bearer ${token}` } : {})
        },
        body: JSON.stringify({ url }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Link Analysis failed");
      await new Promise(r => setTimeout(r, 2500));
      setResult(data);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleBackAction = () => {
    if (isHistoryView) {
      navigate("/simulations/all");
    } else {
      setResult(null);
      setFile(null);
      setUrl("");
    }
  };

  const currentFileName = file?.name || result?.file_name || result?.ai_output?.url || result?.ai_output?.file_name || "Analyzed Data";

  return (
    <>
      <PageMeta title="Analyze | ThreatVisionAI" description="Advanced AI file analysis" />

      <div className="max-w-screen-2xl mx-auto space-y-6">
        <AnimatePresence mode="wait">
          {loading ? (
            <ScanningOverlay key="scanning" isUrl={isUrlAnalysis} />
          ) : !result ? (
            <motion.div key="upload-section" initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">

              {/* FILE ANALYSIS CARD - FULL WIDTH */}
              <div className="bg-white dark:bg-white/[0.03] p-8 rounded-2xl border border-gray-200 dark:border-gray-800 shadow-sm relative overflow-hidden group">
                <div className="absolute -top-10 -right-10 p-4 opacity-[0.02] group-hover:opacity-[0.05] transition-opacity rotate-12">
                    <BoltIcon className="w-64 h-64 text-brand-500" />
                </div>
                <div>
                  <div className="mb-8">
                    <h2 className="text-xl font-bold text-gray-900 dark:text-white font-outfit uppercase tracking-tight">File Engine</h2>
                    <p className="text-sm text-gray-500 dark:text-gray-400 font-outfit mt-1">Scan images and documents for hidden PII & Metadata.</p>
                  </div>
                  <UploadCard onUpload={(f) => setFile(f)} />
                  <div className="mt-8">
                    <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 font-outfit mb-3 uppercase tracking-wider">Contextual Note</label>
                    <textarea
                      className="w-full rounded-xl border border-gray-200 dark:border-gray-700 p-5 text-sm text-gray-700 dark:text-gray-200 bg-gray-50 dark:bg-white/[0.02] focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 transition-all outline-none resize-none font-outfit"
                      placeholder="Enter details about this file..."
                      rows={3} value={caption} onChange={(e) => setCaption(e.target.value)}
                    />
                  </div>
                </div>
                <div className="mt-10 flex justify-end">
                  <button onClick={handleAnalyze} disabled={!file || loading} className="flex items-center gap-3 px-10 py-4 rounded-xl bg-brand-500 hover:bg-brand-600 text-white font-bold text-sm transition-all shadow-theme-lg shadow-brand-500/20 disabled:opacity-50 active:scale-[0.98] uppercase tracking-[0.1em]">
                    Unveil File <BoltIcon className="w-5 h-5" />
                  </button>
                </div>
              </div>

              {/* LINK ANALYSIS CARD - MORE COMPACT */}
              {/* Temporarily commented out Link Engine
              <div className="bg-white dark:bg-white/[0.03] p-8 rounded-2xl border border-gray-200 dark:border-gray-800 shadow-sm relative overflow-hidden group">
                <div className="absolute -top-10 -right-10 p-4 opacity-[0.02] group-hover:opacity-[0.05] transition-opacity -rotate-12">
                    <LinkIcon className="w-64 h-64 text-indigo-500" />
                </div>
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                  <div className="flex-1">
                    <h2 className="text-lg font-bold text-gray-900 dark:text-white font-outfit uppercase tracking-tight">Link Engine</h2>
                    <p className="text-xs text-gray-500 dark:text-gray-400 font-outfit mt-1">Audit URLs for phishing and malicious redirects.</p>

                    <div className="mt-6 relative max-w-2xl">
                        <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-gray-400">
                            <LinkIcon className="w-5 h-5" />
                        </div>
                        <input
                          type="url"
                          value={url}
                          onChange={(e) => setUrl(e.target.value)}
                          placeholder="https://example.com/secure-login"
                          className="w-full pl-12 pr-4 py-4 bg-gray-50 dark:bg-white/[0.02] border border-gray-200 dark:border-gray-800 rounded-xl text-sm font-outfit outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all text-gray-700 dark:text-white"
                        />
                    </div>
                  </div>
                  <div className="flex items-end justify-end pt-4">
                    <button onClick={handleAnalyzeUrl} disabled={!url.trim() || loading} className="flex items-center gap-3 px-10 py-4 rounded-xl bg-indigo-500 hover:bg-indigo-600 text-white font-bold text-sm transition-all shadow-theme-lg shadow-indigo-500/20 disabled:opacity-50 active:scale-[0.98] uppercase tracking-[0.1em]">
                      Audit Link <LinkIcon className="w-5 h-5" />
                    </button>
                  </div>
                </div>
              </div>
              */}

              {error && (
                <div className="p-4 bg-error-50 dark:bg-error-500/10 border border-error-100 dark:border-error-800 text-error-600 dark:text-error-400 rounded-xl text-sm font-medium flex items-center gap-3">
                  <div className="w-1.5 h-1.5 rounded-full bg-error-500" /> {error}
                </div>
              )}
            </motion.div>
          ) : (
            <motion.div key="analysis-results" initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} className="flex flex-col gap-6 lg:flex-row lg:items-start">

              {/* LEFT COLUMN: Main Analysis (Wider) */}
              <div className="flex-1 space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                   <button
                    onClick={handleBackAction}
                    className="w-fit px-5 py-2 text-[10px] font-bold text-brand-500 hover:bg-brand-50 dark:hover:bg-white/[0.05] border border-brand-500/20 rounded-xl transition-all uppercase tracking-widest flex items-center gap-2"
                   >
                      {isHistoryView ? "← Back to History" : "— New Scan"}
                   </button>
                </div>

                <FileInfoCard fileName={currentFileName} fileType={result?.input_type?.toUpperCase() || "Unknown"} />

                {/* CONSEQUENCE CHAIN CARD */}
                <div className="bg-white dark:bg-white/[0.03] p-6 lg:p-8 rounded-2xl border border-gray-100 dark:border-gray-800/50 shadow-sm relative">
                    <div className="flex items-center justify-between mb-8 pb-4 border-b border-gray-50 dark:border-gray-800/30">
                        <div>
                            <h3 className="text-base font-bold text-gray-900 dark:text-white font-outfit tracking-tight uppercase">Consequence Chain</h3>
                            <p className="text-[10px] text-gray-500 dark:text-gray-400 mt-0.5 uppercase tracking-wider">Vulnerability impact flow</p>
                        </div>
                        <div className="flex items-center gap-2">
                            <button
                                onClick={() => setShowFullscreenGraph(true)}
                                className="p-2 text-gray-400 hover:text-brand-500 hover:bg-brand-50 dark:hover:bg-white/10 rounded-lg transition-all"
                                title="View Fullscreen"
                            >
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4" /></svg>
                            </button>
                        </div>
                    </div>
                    <ConsequenceGraph graph={result.consequence_graph} fileName={currentFileName} />
                </div>
              </div>

              {/* RIGHT COLUMN: Metrics (Fixed Width on Large screens) */}
              <div className="w-full lg:w-[420px] space-y-4">
                <div className="flex justify-end">
                   <div className="flex items-center gap-2 px-3 py-1.5 bg-success-50 dark:bg-success-500/10 border border-success-100 dark:border-success-800 rounded-xl w-fit">
                      <div className="w-1.5 h-1.5 rounded-full bg-success-500 shadow-[0_0_8px_rgba(18,183,106,0.3)]" />
                      <span className="text-[10px] font-bold text-success-700 dark:text-success-400 uppercase tracking-widest">Analysis Complete</span>
                   </div>
                </div>
                <RiskMeter risk={extractRisk(result)} />
                <MetadataExposer metadataExposure={result.metadata_exposure} analysisData={result} />
                <ViewFullReport onOpenReport={() => setShowReport(true)} />
              </div>

            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* FULL REPORT MODAL */}
      <AnimatePresence>
        {showReport && result && (
          <FullReportModal data={result} onClose={() => setShowReport(false)} />
        )}
      </AnimatePresence>

      {/* 🔥 FULLSCREEN MODAL */}
      <AnimatePresence>
        {showFullscreenGraph && result && (
          <div className="fixed inset-0 z-[999999] flex items-center justify-center p-4">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setShowFullscreenGraph(false)} className="absolute inset-0 bg-gray-900/40 backdrop-blur-md" />
            <motion.div initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.98 }} className="relative w-full h-full max-w-[98vw] max-h-[95vh] bg-white dark:bg-[#020617] rounded-3xl border border-gray-200 dark:border-gray-800 shadow-2xl overflow-hidden flex flex-col">
              <div className="px-6 py-4 border-b border-gray-100 dark:border-gray-800 flex items-center justify-between">
                <h3 className="text-sm font-bold text-gray-900 dark:text-white uppercase tracking-widest">Interactive Threat Graph</h3>
                <button onClick={() => setShowFullscreenGraph(false)} className="p-2 hover:bg-gray-100 dark:hover:bg-white/5 rounded-lg transition-all"><CloseIcon className="w-4 h-4" /></button>
              </div>
              <div className="flex-1 p-2 bg-gray-50/50 dark:bg-black/20">
                <ConsequenceGraph graph={result.consequence_graph} fileName={currentFileName} />
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
