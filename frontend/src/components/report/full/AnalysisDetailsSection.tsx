export default function AnalysisDetailsSection({ data }: any) {
  const inputType = data?.input_type;
  const ai = data?.ai_output;

  if (!ai) return null;

  return (
    <section className="rounded-xl bg-white dark:bg-slate-800 p-4 space-y-4 border border-gray-200 dark:border-gray-700">
      <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Analysis Details</h3>

      {/* FILE TYPE */}
      <div className="text-sm text-gray-700 dark:text-gray-300">
        <strong>Input Type:</strong> {inputType}
      </div>

      {/* IMAGE ANALYSIS */}
      {inputType === "image" && (
        <div className="space-y-2 text-sm text-gray-700 dark:text-gray-300">
          <p><strong>Faces Detected:</strong> {ai.face_count}</p>
          <p><strong>Objects Detected:</strong> {ai.scene_objects?.length || 0}</p>
          <p><strong>Sensitive Text Items:</strong> {ai.ocr_sensitive_data?.length || 0}</p>
          <p><strong>Documents in Image:</strong> {ai.documents?.length || 0}</p>
          <p><strong>QR / Barcode:</strong> {(ai.qr_bboxes?.length || 0) + (ai.barcode_bboxes?.length || 0)}</p>
        </div>
      )}

      {/* DOCUMENT ANALYSIS */}
      {inputType === "document" && (
        <div className="space-y-2 text-sm text-gray-700 dark:text-gray-300">
          <p><strong>Pages:</strong> {ai.details?.pages}</p>
          <p><strong>Embedded Images:</strong> {ai.details?.embedded_images_count}</p>
          <p><strong>Sensitive Text Items:</strong> {ai.details?.sensitive_data?.length || 0}</p>
          <p><strong>External Links:</strong> {ai.details?.links?.length || 0}</p>
        </div>
      )}
    </section>
  );
}
