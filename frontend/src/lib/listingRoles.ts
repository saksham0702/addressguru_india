/**
 * Maps backend Prisma `roles` array (`ADMIN`, `MODERATOR`, `BUSINESS_OWNER`, `USER`)
 * to the normalized frontend display role used in admin listing tables and filters.
 *
 * Legacy SQL (`roles_202612301258.sql`):
 *   1 = Admin  -> ADMIN          -> "admin"
 *   2 = User   -> USER           -> "user"
 *   3 = Agent  -> BUSINESS_OWNER -> "agent"
 *   4 = Editor -> MODERATOR      -> "editor"
 */
export function resolveCreatedByRole(createdBy: any): string {
  const rolesRaw: unknown[] = Array.isArray(createdBy?.roles) ? createdBy.roles : [];
  const rolesUpper = rolesRaw.map((r) => String(r || "").toUpperCase());

  if (rolesUpper.includes("ADMIN")) return "admin";
  if (rolesUpper.includes("MODERATOR") || rolesUpper.includes("EDITOR")) return "editor";
  if (rolesUpper.includes("BUSINESS_OWNER") || rolesUpper.includes("AGENT")) return "agent";
  if (rolesUpper.includes("USER")) return "user";

  const single = String(createdBy?.role || "").trim().toLowerCase();
  if (single === "admin") return "admin";
  if (single === "moderator" || single === "editor") return "editor";
  if (single === "business_owner" || single === "agent") return "agent";
  if (single === "user") return "user";

  return "user";
}

export function normalizeCreatedBy<T extends Record<string, any> | null | undefined>(
  createdBy: T
): T {
  if (!createdBy || typeof createdBy !== "object") return createdBy;
  return {
    ...createdBy,
    role: resolveCreatedByRole(createdBy),
  };
}

/**
 * Resolves a business listing logo using ONLY real stored fields (`logo`, `photo`, `path`).
 * Never invents fake/default logos when the record has none.
 */
export function resolveLegacyBusinessLogo(item: any): string {
  const direct = typeof item?.logo === "string" ? item.logo.trim() : "";
  const photo = typeof item?.photo === "string" ? item.photo.trim() : "";
  const raw = direct || photo;
  if (!raw) return "";
  if (/^(https?:\/\/|\/|data:)/i.test(raw)) return raw;
  const pathPrefix = typeof item?.path === "string" ? item.path.trim().replace(/\/+$/, "") : "";
  if (pathPrefix && !raw.includes("/")) {
    return `${pathPrefix}/${raw}`;
  }
  return raw;
}
