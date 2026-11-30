export default function RecommendationsSection({ data }: any) {
  const recs = data?.ai_output?.risk_assessment?.recommendations || [];

  if (!recs.length) return null;

  return (
    <section className="rounded-xl bg-white dark:bg-slate-800 p-4 border border-gray-200 dark:border-gray-700">
      <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Recommendations</h3>

      <ul className="mt-2 list-disc pl-5 text-sm text-gray-700 dark:text-gray-300">
        {recs.map((r: string, i: number) => (
          <li key={i}>{r}</li>
        ))}
      </ul>
    </section>
  );
}
