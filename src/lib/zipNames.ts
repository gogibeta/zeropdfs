import type JSZip from 'jszip';

/** JSZip silently replaces existing entries. Allocate the name at insertion
 * time, including conflicts with a user's own "name_2.ext", not just name.ext. */
export function uniqueZipName(archive: Pick<JSZip, 'files'>, desiredName: string): string {
  const used = (name: string) => Object.prototype.hasOwnProperty.call(archive.files, name);
  if (!used(desiredName)) return desiredName;

  const dot = desiredName.lastIndexOf('.');
  const split = dot > desiredName.lastIndexOf('/') + 1 ? dot : desiredName.length;
  const stem = desiredName.slice(0, split);
  const ext = desiredName.slice(split);
  let suffix = 2;
  while (used(`${stem}_${suffix}${ext}`)) suffix++;
  return `${stem}_${suffix}${ext}`;
}
