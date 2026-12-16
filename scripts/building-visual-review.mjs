// Historical positive reviews predate the verdict field. A new binary needs its own evidence.
export function buildingVisualReview(record, filename, sha256) {
  if (!record || record.filename !== filename || record.sha256 !== sha256 || !record.reference) return;
  const verdict = record.verdict ?? 'meets';
  const reason = record.reason || record.features;
  if (!reason || !['meets', 'improve', 'check'].includes(verdict)) return;
  return {verdict, reason, reference: record.reference};
}
