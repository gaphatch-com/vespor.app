// Regular storage keys start with a user ID. This prefix exists only in the
// database while an upload is in progress.
export const PENDING_UPLOAD_PREFIX = "pending-upload:"
export const visibleStorageFile = {
  bucketPath: { not: { startsWith: PENDING_UPLOAD_PREFIX } },
}
