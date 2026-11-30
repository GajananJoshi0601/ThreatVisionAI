import { useState } from "react";

export default function RawDataSection({ data }: any) {
  const [open, setOpen] = useState(false);

  return (
    <section className="rounded-xl bg-white dark:bg-slate-800 p-4 border border-gray-200 dark:border-gray-700">
      <button
        onClick={() => setOpen(!open)}
        className="text-sm text-indigo-600 hover:text-indigo-800 dark:text-indigo-400 dark:hover:text-indigo-300 hover:underline"
      >
        {open ? "Hide Raw Data" : "View Raw Data"}
      </button>

      {open && (
        <pre className="mt-3 max-h-64 overflow-auto rounded bg-gray-900 p-3 text-xs text-green-400 text-left">
          {JSON.stringify(data, null, 2)}
        </pre>
      )}
    </section>
  );
}
