import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import PageMeta from "../components/common/PageMeta";
import { FileIcon, TimeIcon, TrashBinIcon, BoltIcon } from "../icons";
import { motion, AnimatePresence } from "framer-motion";

export default function AllSimulations() {
  const [simulations, setSimulations] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();

  const fetchSimulations = async () => {
    const token = localStorage.getItem("access_token");
    if (!token) {
      setError("Please sign in to view your history.");
      setLoading(false);
      return;
    }

    try {
      const res = await fetch("http://127.0.0.1:8000/api/simulations/", {
        headers: {
          "Authorization": `Bearer ${token}`
        }
      });
      if (!res.ok) throw new Error("Failed to fetch simulations");
      const data = await res.json();
      setSimulations(data);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSimulations();
  }, []);

  const handleDelete = async (e: React.MouseEvent, id: number) => {
    e.stopPropagation();
    if (!window.confirm("Are you sure you want to delete this simulation?")) return;

    const token = localStorage.getItem("access_token");
    try {
      const res = await fetch(`http://127.0.0.1:8000/api/simulations/${id}/`, {
        method: "DELETE",
        headers: {
          "Authorization": `Bearer ${token}`
        }
      });
      if (res.ok) {
        setSimulations(prev => prev.filter(sim => sim.id !== id));
      }
    } catch (err) {
      console.error("Delete failed", err);
    }
  };

  const handleDeleteAll = async () => {
    if (!window.confirm("CRITICAL: Are you sure you want to delete ALL simulation history? This cannot be undone.")) return;

    const token = localStorage.getItem("access_token");
    try {
      const res = await fetch(`http://127.0.0.1:8000/api/simulations/`, {
        method: "DELETE",
        headers: {
          "Authorization": `Bearer ${token}`
        }
      });
      if (res.ok) {
        setSimulations([]);
      }
    } catch (err) {
      console.error("Bulk delete failed", err);
    }
  };

  const getRiskStyle = (level: string) => {
    switch (level?.toUpperCase()) {
      case "HIGH": return "text-error-600 bg-error-50 dark:bg-error-500/10 border-error-100 dark:border-error-800";
      case "MEDIUM": return "text-warning-600 bg-warning-50 dark:bg-warning-500/10 border-warning-100 dark:border-warning-800";
      default: return "text-success-600 bg-success-50 dark:bg-success-500/10 border-success-100 dark:border-success-800";
    }
  };

  return (
    <>
      <PageMeta title="Analysis History | ThreatVisionAI" description="View and manage your past file analyses." />

      <div className="space-y-8">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-title-sm font-semibold text-gray-800 dark:text-white font-outfit uppercase tracking-tight">
              Analysis History
            </h1>
            <p className="text-theme-sm text-gray-500 dark:text-gray-400 mt-1">
              Your previous security insights organized by threat level.
            </p>
          </div>
          <div className="flex items-center gap-3">
            {simulations.length > 0 && (
                <button
                    onClick={handleDeleteAll}
                    className="flex items-center gap-2 px-5 py-2.5 border border-error-200 dark:border-error-800/30 text-error-600 hover:bg-error-50 dark:hover:bg-error-500/10 font-medium text-sm rounded-xl transition-all active:scale-95"
                >
                    <TrashBinIcon className="w-4 h-4" />
                    Clear All
                </button>
            )}
            <button
                onClick={() => navigate("/analyze")}
                className="flex items-center gap-2 px-5 py-2.5 bg-brand-500 hover:bg-brand-600 text-white font-medium text-sm rounded-xl transition-all shadow-theme-md active:scale-95"
            >
                <BoltIcon className="w-4 h-4" />
                New Scan
            </button>
          </div>
        </div>

        {loading ? (
          <div className="flex flex-col items-center justify-center p-20 bg-white dark:bg-white/[0.03] rounded-2xl border border-gray-200 dark:border-gray-800">
            <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-brand-500 mb-4"></div>
            <p className="text-theme-sm text-gray-500 font-medium font-outfit">Retrieving History...</p>
          </div>
        ) : error ? (
          <div className="p-6 bg-error-50 dark:bg-error-500/10 text-error-600 rounded-2xl border border-error-100 dark:border-error-800 text-theme-sm font-medium font-outfit">
            {error}
          </div>
        ) : simulations.length === 0 ? (
          <div className="p-20 text-center bg-white dark:bg-white/[0.03] rounded-2xl border border-dashed border-gray-300 dark:border-gray-700">
            <div className="p-4 bg-gray-50 dark:bg-gray-800 rounded-full w-16 h-16 flex items-center justify-center mx-auto mb-4">
                <FileIcon className="w-8 h-8 text-gray-400" />
            </div>
            <h3 className="text-lg font-semibold text-gray-800 dark:text-white font-outfit">No scans found</h3>
            <p className="text-theme-sm text-gray-500 dark:text-gray-400 mt-2 max-w-xs mx-auto font-outfit">
                Start by analyzing your first file to see your history here.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <AnimatePresence mode="popLayout">
              {simulations.map((sim) => (
                <motion.div
                  key={sim.id}
                  layout
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  onClick={() => navigate(`/analyze`, { state: { result: sim.analysis_data } })}
                  className="group flex flex-col p-6 bg-white dark:bg-white/[0.03] rounded-2xl border border-gray-200 dark:border-gray-800 hover:border-brand-500/50 transition-all cursor-pointer shadow-theme-sm hover:shadow-theme-md"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-4">
                        <div className={`p-3 rounded-xl border ${getRiskStyle(sim.risk_level)}`}>
                            <FileIcon className="w-5 h-5" />
                        </div>
                        <div className="max-w-[180px] sm:max-w-xs">
                            <h3 className="text-base font-semibold text-gray-800 dark:text-white truncate group-hover:text-brand-500 transition-colors font-outfit">
                                {sim.file_name}
                            </h3>
                            <div className="flex items-center gap-3 text-theme-xs text-gray-500 dark:text-gray-400 mt-1 uppercase font-bold tracking-wider font-outfit">
                                <span className="flex items-center gap-1 normal-case font-medium">
                                    <TimeIcon className="w-3 h-3 text-gray-400" />
                                    {new Date(sim.created_at).toLocaleDateString()}
                                </span>
                                <span className="px-1.5 py-0.5 bg-gray-100 dark:bg-white/10 rounded text-[8px]">
                                    {sim.file_type}
                                </span>
                            </div>
                        </div>
                    </div>

                    <button
                        onClick={(e) => handleDelete(e, sim.id)}
                        className="p-2 text-gray-400 hover:text-error-600 hover:bg-error-50 dark:hover:bg-error-500/10 rounded-lg transition-all active:scale-90"
                    >
                        <TrashBinIcon className="w-4.5 h-4.5" />
                    </button>
                  </div>

                  <div className="mt-8 flex items-end justify-between border-t border-gray-100 dark:border-gray-800 pt-4">
                    <div className="space-y-1">
                        <p className="text-[10px] text-gray-400 uppercase font-black tracking-widest font-outfit">Risk Analysis</p>
                        <div className={`px-2.5 py-1 rounded-lg border inline-block text-[9px] font-black uppercase tracking-widest font-outfit ${getRiskStyle(sim.risk_level)}`}>
                            {sim.risk_level}
                        </div>
                    </div>

                    <div className="text-right">
                        <p className="text-[10px] text-gray-400 uppercase font-black tracking-widest mb-1 font-outfit">Score</p>
                        <p className={`text-2xl font-black font-outfit ${sim.risk_score > 70 ? 'text-error-600' : sim.risk_score > 30 ? 'text-warning-600' : 'text-success-600'}`}>
                            {Math.round(sim.risk_score)}%
                        </p>
                    </div>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        )}
      </div>
    </>
  );
}
