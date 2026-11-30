export default function EvidenceSection({ data }: any) {
  const inputType = data?.input_type;
  const ai = data?.ai_output;

  if (!ai || !inputType) return null;

  /* =====================================================
     IMAGE EVIDENCE
  ===================================================== */
  if (inputType === "image") {
    const faces = ai.face_bboxes || [];
    const objects = ai.object_bboxes || [];
    const qr = ai.qr_bboxes || [];

    const hasEvidence = faces.length || objects.length || qr.length;

    return (
      <section className="rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-slate-800 p-4">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
          Evidence Found
        </h3>

        {!hasEvidence ? (
          <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">
            No visual evidence detected in this image.
          </p>
        ) : (
          <ul className="mt-3 space-y-1 text-sm text-gray-700 dark:text-gray-300">
            {faces.length > 0 && (
              <li>👤 Faces detected: {faces.length}</li>
            )}
            {objects.length > 0 && (
              <li>📦 Objects detected: {objects.length}</li>
            )}
            {qr.length > 0 && (
              <li>🔗 QR / Barcode detected</li>
            )}
          </ul>
        )}
      </section>
    );
  }

  /* =====================================================
     DOCUMENT EVIDENCE
  ===================================================== */
  if (inputType === "document") {
    const details = ai.details || {};
    const embeddedCount = details.embedded_images_count || 0;
    const analyzedImages = ai.image_analysis || [];

    return (
      <section className="rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-slate-800 p-4">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
          Evidence Found
        </h3>

        {/* ❌ NO IMAGES */}
        {embeddedCount === 0 && (
          <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">
            No embedded images detected in document.
          </p>
        )}

        {/* ⚠️ IMAGES BUT NOT ANALYZED */}
        {embeddedCount > 0 && analyzedImages.length === 0 && (
          <p className="mt-2 text-sm text-yellow-600 dark:text-yellow-400">
            {embeddedCount} embedded image(s) detected, but detailed image
            analysis could not be performed.
          </p>
        )}

        {/* ✅ FULL ANALYSIS */}
        {analyzedImages.length > 0 && (
          <div className="mt-3 space-y-3 text-sm">
            {analyzedImages.map((img: any, idx: number) => (
              <div
                key={idx}
                className="rounded-lg border border-gray-200 dark:border-gray-600
                           bg-gray-50 dark:bg-slate-700/50 p-3"
              >
                <p className="font-medium text-gray-900 dark:text-white">
                  Embedded Image #{idx + 1}
                </p>

                <ul className="ml-4 mt-1 list-disc text-gray-700 dark:text-gray-300">
                  <li>👤 Faces: {img.face_count}</li>
                  <li>🔗 QR Detected: {img.qr_detected ? "Yes" : "No"}</li>
                  <li>
                    🧾 Sensitive Text: {img.ocr_sensitive?.length || 0}
                  </li>
                </ul>
              </div>
            ))}
          </div>
        )}
      </section>
    );
  }

  return null;
}
