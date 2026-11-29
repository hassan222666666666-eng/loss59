import { ShelfPhoto } from '../../types';
import { getCutoffDateKey } from '../../utils/arabicText';

/**
 * A "ghost" record is an orphaned photo row left behind when older versions
 * wiped `dataUrl` to '' and marked `imageCleaned: true` instead of deleting the row.
 */
export function isGhostPhotoRecord(
  photo: Pick<ShelfPhoto, 'dataUrl' | 'imageCleaned'> | null | undefined
): boolean {
  if (!photo) return true;
  if (photo.imageCleaned === true) return true;
  return typeof photo.dataUrl !== 'string' || photo.dataUrl.trim().length === 0;
}

export function filterActivePhotos(photos: ShelfPhoto[]): ShelfPhoto[] {
  return photos.filter((p) => !isGhostPhotoRecord(p));
}

export interface PhotoCleanupPartition {
  deleteIds: string[];
  remainingPhotos: ShelfPhoto[];
  deletedExpiredCount: number;
  deletedGhostCount: number;
}

export function partitionPhotosForCleanup(params: {
  photos: ShelfPhoto[];
  keepDays: number;
  ignoreAgeCutoff?: boolean;
  autoDeleteEnabled?: boolean;
  referenceTs?: number;
}): PhotoCleanupPartition {
  const {
    photos,
    keepDays,
    ignoreAgeCutoff = false,
    autoDeleteEnabled = true,
    referenceTs = Date.now(),
  } = params;

  const cutoffDateKey = getCutoffDateKey(keepDays, referenceTs);
  const deleteIds: string[] = [];
  const remainingPhotos: ShelfPhoto[] = [];
  let deletedExpiredCount = 0;
  let deletedGhostCount = 0;

  for (const photo of photos) {
    if (isGhostPhotoRecord(photo)) {
      deleteIds.push(photo.id);
      deletedGhostCount += 1;
      continue;
    }

    const shouldDeleteExpired =
      (autoDeleteEnabled || ignoreAgeCutoff) &&
      photo.done === true &&
      (ignoreAgeCutoff || photo.dateKey < cutoffDateKey);

    if (shouldDeleteExpired) {
      deleteIds.push(photo.id);
      deletedExpiredCount += 1;
      continue;
    }

    remainingPhotos.push(photo);
  }

  return {
    deleteIds,
    remainingPhotos,
    deletedExpiredCount,
    deletedGhostCount,
  };
}
