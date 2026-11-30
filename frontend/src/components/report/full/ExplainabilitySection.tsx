type Explanation = {
  feature: string;
  impact: number;
};

type Props = {
  riskScore?: {
    score: number;
    level: string;
  };
  explainability?: {
    explanations: Explanation[];
  };
};

const FEATURE_LABELS: Record<string, string> = {
  face_count: "Faces",
  sensitive_documents: "Sensitive Docs",
  ocr_sensitive_count: "Sensitive Text",
  gps_present: "Location",
  exif_present: "Metadata (EXIF)",
  external_links: "External Links",
  embedded_images: "Embedded Images",
};

const COLORS = [
  "#6366F1",
  "#F59E0B",
  "#EF4444",
  "#10B981",
  "#3B82F6",
  "#8B5CF6",
];


export default function ExplainabilitySection({
  riskScore,
  explainability,
}: Props) {
  if (!riskScore || !explainability?.explanations?.length) {
    return (
      <div className="rounded-xl border p-4 text-sm text-gray-500 dark:text-gray-400 border-gray-200 dark:border-gray-700">
        No explainability data available.
      </div>
    );
  }

  const data = explainability.explanations.filter((e) => e.impact > 0);
  const total = data.reduce((s, d) => s + d.impact, 0);

  let cumulative = 0;

  return (
    <section className="rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-slate-800 p-6">
      <h3 className="mb-6 text-lg font-semibold text-gray-900 dark:text-white">
        Why this file is risky
      </h3>

      <div className="flex flex-col lg:flex-row items-center gap-10">
        {/* ===== DONUT ===== */}
        <div className="relative">
          <svg
            width="180"
            height="180"
            viewBox="0 0 42 42"
            className="text-gray-300 dark:text-slate-700"
          >
            {/* background ring */}
            <circle
              cx="21"
              cy="21"
              r="14"
              fill="none"
              stroke="currentColor"
              strokeWidth="4"
            />

            {data.map((item, idx) => {
              const value = (item.impact / total) * 100;
              const dashArray = `${value} ${100 - value}`;
              const dashOffset = 25 - cumulative;
              cumulative += value;

              return (
                <circle
                  key={idx}
                  cx="21"
                  cy="21"
                  r="14"
                  fill="none"
                  stroke={COLORS[idx % COLORS.length]}
                  strokeWidth="4"
                  strokeDasharray={dashArray}
                  strokeDashoffset={dashOffset}
                  strokeLinecap="round"
                />
              );
            })}
          </svg>

          {/* Center score */}
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-3xl font-bold text-gray-900 dark:text-white">
              {riskScore.score}
            </span>
            <span className="text-xs tracking-wide text-gray-500 dark:text-gray-400">
              SCORE
            </span>
          </div>

          {/* Risk level */}
          <div className="mt-3 text-center text-sm font-medium text-yellow-600 dark:text-yellow-400">
            {riskScore.level}
          </div>
        </div>

        {/* ===== LEGEND ===== */}
        <div className="w-full max-w-sm space-y-3">
          {data.map((item, idx) => (
            <div
              key={idx}
              className="flex items-center justify-between rounded-lg px-4 py-2
                         bg-gray-50 dark:bg-slate-700/50
                         border border-gray-200 dark:border-gray-600"
            >
              <div className="flex items-center gap-3">
                <span
                  className="h-3 w-3 rounded-full"
                  style={{ backgroundColor: COLORS[idx % COLORS.length] }}
                />
                <span className="text-sm text-gray-700 dark:text-gray-200">
                  {FEATURE_LABELS[item.feature] || item.feature}
                </span>
              </div>

              <span className="text-sm font-semibold text-gray-900 dark:text-white">
                {item.impact}
              </span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
