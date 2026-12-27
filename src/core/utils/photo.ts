import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';

/** Sharp enough to read a receipt, small enough for slow mobile data (a few hundred KB, not several MB). */
const LONGEST_SIDE = 1600;

/** Photos go over mobile data, so they get longer than the usual 15 seconds. */
export const UPLOAD_TIMEOUT_MS = 90_000;

/** A smaller copy of a photo to upload. If it cannot be made, the original is used. */
export async function shrinkPhoto(photo: { uri: string; width: number; height: number }): Promise<string> {
  try {
    const context = ImageManipulator.manipulate(photo.uri);
    if (Math.max(photo.width, photo.height) > LONGEST_SIDE) {
      context.resize(photo.width >= photo.height ? { width: LONGEST_SIDE } : { height: LONGEST_SIDE });
    }
    const image = await context.renderAsync();
    return (await image.saveAsync({ compress: 0.7, format: SaveFormat.JPEG })).uri;
  } catch {
    return photo.uri;
  }
}
