import defaults from "@/content/defaults.json";
export const credentials = defaults.credentials;
import type { CredentialKind } from "./catalog";
export { credentialKinds, type CredentialKind } from "./catalog";
export function filterCredentials(kind: CredentialKind, query = "") {
  const normalized = query.trim().toLowerCase();
  return credentials.filter(
    (credential) =>
      (kind === "All" || credential.kind === kind) &&
      [credential.title, credential.desc, credential.kind].join(" ").toLowerCase().includes(normalized),
  );
}
export const certificationCount = filterCredentials("Certification").length;
