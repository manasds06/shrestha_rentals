// Files travel through a server action. next.config.js allows 5 MB a request,
// and some hosts (Vercel) stop at 4.5 MB, so files stop a little below that.
export const MAX_UPLOAD_MB = 4;

export const fileTooBig = (file: { size: number }) =>
  file.size > MAX_UPLOAD_MB * 1024 * 1024
    ? `This file is ${(file.size / 1024 / 1024).toFixed(1)} MB. The limit is ${MAX_UPLOAD_MB} MB.`
    : "";
