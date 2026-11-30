export default function MetadataReportSection({ data }: any) {
  const meta = data?.metadata_exposure;

  return (
    <section className="rounded-xl bg-white dark:bg-slate-800 p-4 border border-gray-200 dark:border-gray-700">
      <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Metadata Analysis</h3>

      {!meta || meta.score === 0 ? (
        <p className="mt-2 text-sm text-green-600 dark:text-green-400">
          No harmful metadata detected.
        </p>
      ) : (
        <p className="mt-2 text-sm text-yellow-600 dark:text-yellow-400">
          Metadata exposure level: {meta.level} ({meta.score}%)
        </p>
      )}
    </section>
  );
}
