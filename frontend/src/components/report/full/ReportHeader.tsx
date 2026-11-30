export default function ReportHeader({ data, onClose }: any) {
  return (
    <div className="flex items-start justify-between border-b border-gray-200 dark:border-gray-700 pb-4">
      <div>
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Full Security Report</h2>
        <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
          Detailed analysis of the uploaded file
        </p>
      </div>

      <button
        onClick={onClose}
        className="text-xl text-gray-400 hover:text-gray-900 dark:hover:text-white"
      >
        ✕
      </button>
    </div>
  );
}
