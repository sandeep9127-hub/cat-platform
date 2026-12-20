import { createHash } from "node:crypto";

/** Short fingerprint of a stored password hash. A link sign-in records it; a later password change makes it stop matching. */
export function pwFingerprint(hash: string | null | undefined): string {
  return createHash("sha256").update(hash ?? "none").digest("hex").slice(0, 16);
}
