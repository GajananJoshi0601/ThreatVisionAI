export default function RiskOverviewSection({ data }: any) {
  const risk = data?.risk_score;

  if (!risk) return null;

  return (
    <section className="rounded-xl bg-white dark:bg-slate-800 p-4 border border-gray-200 dark:border-gray-700">
      <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Risk Overview</h3>
    
      <p className="mt-2 text-sm text-gray-700 dark:text-gray-300">
        Risk Level: {" "}
        <strong className="text-gray-900 dark:text-white">{risk.level}</strong>
      </p>
    
      <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">
        Overall Risk Score: {" "}
        <strong className="text-gray-900 dark:text-white">{risk.score}%</strong>
      </p>
    </section>
  );
}
