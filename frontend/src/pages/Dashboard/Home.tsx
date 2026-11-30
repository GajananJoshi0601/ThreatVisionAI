import { useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import PageMeta from "../../components/common/PageMeta";
import { BoltIcon, LockIcon, AlertIcon, FileIcon, EyeIcon } from "../../icons";

const SummaryCard = ({ title, value, icon, color, description }: any) => (
  <div className="p-6 bg-white dark:bg-white/[0.03] rounded-2xl border border-gray-200 dark:border-gray-800 shadow-sm hover:shadow-theme-md transition-all duration-300">
    <div className="flex items-start justify-between">
      <div className="space-y-1">
        <p className="text-[10px] font-bold text-gray-400 dark:text-gray-500 uppercase tracking-[0.15em] font-outfit">{title}</p>
        <h3 className="text-2xl font-bold text-gray-800 dark:text-white font-outfit">{value}</h3>
        <p className="text-theme-xs text-gray-500 dark:text-gray-400 font-outfit">{description}</p>
      </div>
      <div className={`p-3 rounded-xl bg-${color}-50 dark:bg-${color}-500/10 text-${color}-600 dark:text-${color}-400 border border-${color}-100/50 dark:border-${color}-500/20`}>
        {icon}
      </div>
    </div>
  </div>
);

const ActionCard = ({ title, description, icon, onClick, color }: any) => (
  <button
    onClick={onClick}
    className="flex flex-col items-center p-8 bg-white dark:bg-white/[0.03] rounded-2xl border-2 border-dashed border-gray-200 dark:border-gray-800 hover:border-brand-500 dark:hover:border-brand-500 hover:bg-brand-50/10 transition-all group relative overflow-hidden"
  >
    <div className={`p-5 rounded-2xl bg-${color}-50 dark:bg-${color}-500/10 text-${color}-600 dark:text-${color}-400 group-hover:scale-110 transition-transform relative z-10 border border-${color}-100/50 dark:border-${color}-500/20`}>
      {icon}
    </div>
    <h3 className="text-base font-bold text-gray-800 dark:text-white mt-5 font-outfit uppercase tracking-tight z-10">{title}</h3>
    <p className="text-sm text-gray-500 dark:text-gray-400 text-center mt-2 leading-relaxed font-outfit max-w-[200px] z-10">
      {description}
    </p>
  </button>
);

export default function Home() {
  const navigate = useNavigate();
  const [stats, setStats] = useState({
    total_scanned: 0,
    privacy_leaks: 0,
    hidden_data: 0,
    safety_score: 100
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      const token = localStorage.getItem("access_token");
      if (!token) {
        setLoading(false);
        return;
      }

      try {
        const res = await fetch("http://127.0.0.1:8000/api/stats/", {
          headers: { "Authorization": `Bearer ${token}` }
        });
        if (res.ok) {
          const data = await res.json();
          setStats(data);
        }
      } catch (err) {
        console.error("Failed to fetch stats", err);
      } finally {
        setLoading(false);
      }
    };

    fetchStats();
  }, []);

  return (
    <>
      <PageMeta
        title="Privacy Command Center | ThreatVisionAI"
        description="Unified Overview of Threat Analysis"
      />

      <div className="space-y-10">
        {/* Welcome Section */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="max-w-2xl">
            <h1 className="text-title-sm font-bold text-gray-800 dark:text-white font-outfit tracking-tight">
              Privacy Command Center
            </h1>
            <p className="text-theme-sm text-gray-500 dark:text-gray-400 mt-1 font-outfit">
              Unveil hidden threats and PII leaks in your files before you share them with the world.
            </p>
          </div>
          <div className="flex items-center gap-2 px-4 py-2 bg-success-50 dark:bg-success-500/10 border border-success-100 dark:border-success-800 rounded-xl">
             <div className="w-2 h-2 rounded-full bg-success-500 animate-pulse shadow-[0_0_8px_rgba(18,183,106,0.5)]"></div>
             <span className="text-xs font-bold text-success-700 dark:text-success-400 uppercase tracking-widest font-outfit">AI Engine: Online</span>
          </div>
        </div>

        {/* Core Metrics Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          <SummaryCard
            title="Files Scanned"
            value={loading ? "..." : stats.total_scanned}
            icon={<FileIcon className="w-6 h-6" />}
            color="brand"
            description="Total items analyzed"
          />
          <SummaryCard
            title="Privacy Leaks"
            value={loading ? "..." : stats.privacy_leaks}
            icon={<AlertIcon className="w-6 h-6" />}
            color="error"
            description="Potential exposures"
          />
          <SummaryCard
            title="Hidden Data"
            value={loading ? "..." : stats.hidden_data}
            icon={<EyeIcon className="w-6 h-6" />}
            color="warning"
            description="Metadata tags found"
          />
          <SummaryCard
            title="Safety Score"
            value={loading ? "..." : `${stats.safety_score}%`}
            icon={<LockIcon className="w-6 h-6" />}
            color="success"
            description="Average file safety"
          />
        </div>

        {/* Quick Actions */}
        <div className="space-y-6">
          <h2 className="text-lg font-bold text-gray-800 dark:text-white font-outfit uppercase tracking-tight">Start New Analysis</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <ActionCard
              title="Privacy Guard"
              description="Scan for PII, faces, and location data."
              icon={<LockIcon className="w-7 h-7" />}
              color="brand"
              onClick={() => navigate("/analyze")}
            />
            <ActionCard
              title="Threat Detection"
              description="Check for malicious links or phishing signals."
              icon={<AlertIcon className="w-7 h-7" />}
              color="error"
              onClick={() => navigate("/analyze")}
            />
            <ActionCard
              title="Metadata Pro"
              description="Extract and review hidden file properties."
              icon={<BoltIcon className="w-7 h-7" />}
              color="warning"
              onClick={() => navigate("/analyze")}
            />
          </div>
        </div>

        {/* Security Insight Banner */}
        <div className="p-6 bg-brand-50 dark:bg-brand-500/5 rounded-2xl border border-brand-100 dark:border-brand-800 flex items-center gap-6 relative overflow-hidden">
          <div className="hidden sm:block p-4 bg-white dark:bg-white/[0.05] rounded-xl text-brand-500 shadow-sm z-10 border border-brand-100/50 dark:border-brand-500/20">
             <BoltIcon className="w-6 h-6" />
          </div>
          <div className="z-10">
            <h4 className="text-[10px] font-black text-brand-600 dark:text-brand-400 uppercase tracking-[0.2em] font-outfit">Privacy Insight</h4>
            <p className="text-theme-sm text-brand-800 dark:text-brand-200 mt-1 font-outfit leading-relaxed">
              "Photos taken with modern smartphones often contain GPS coordinates. Sharing them reveals your exact location to anyone who downloads the file."
            </p>
          </div>
          <div className="absolute right-0 top-0 opacity-[0.03] dark:opacity-[0.05] pointer-events-none">
             <BoltIcon className="w-40 h-40 -mr-10 -mt-10 rotate-12" />
          </div>
        </div>
      </div>
    </>
  );
}
