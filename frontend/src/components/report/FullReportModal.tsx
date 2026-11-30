import { motion } from "framer-motion";
import { useEffect } from "react";
import ReportHeader from "./full/ReportHeader";
import RiskOverviewSection from "./full/RiskOverviewSection";
import MetadataReportSection from "./full/MetadataReportSection";
import AnalysisDetailsSection from "./full/AnalysisDetailsSection";
import RecommendationsSection from "./full/RecommendationsSection";
import RawDataSection from "./full/RawDataSection";
import ExplainabilitySection from "./full/ExplainabilitySection";
import EvidenceSection from "./full/EvidenceSection";



type Props = {
  data: any;
  onClose: () => void;
};

export default function FullReportModal({ data, onClose }: Props) {
  useEffect(() => {
    document.body.style.overflow = "hidden";
    
    return () => {
      document.body.style.overflow = "unset";
    };
  }, []);
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/60 dark:bg-black/80">
      <motion.div
        initial={{ opacity: 0, y: 40 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 40 }}
        className="w-[90%] max-w-5xl max-h-[90vh] overflow-y-auto 
                   rounded-2xl bg-white dark:bg-slate-900 p-6 text-gray-900 dark:text-white shadow-xl"
      >
        {/* Header */}
        <ReportHeader data={data} onClose={onClose} />

        <div className="mt-6 space-y-6">
          <RiskOverviewSection data={data} />
          <ExplainabilitySection
          riskScore={data.risk_score}
            explainability={data.explainability}
          />

          <MetadataReportSection data={data} />
          <AnalysisDetailsSection data={data} />
          <EvidenceSection data={data} />
          <RecommendationsSection data={data} />
          <RawDataSection data={data} />
        </div>
      </motion.div>
    </div>
  );
}
