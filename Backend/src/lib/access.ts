import type { User } from "@prisma/client";

type Gate = Pick<User, "status" | "verificationStatus">;

// Documents a buyer must have sent before the first approval. The categories that need a business registration
// number match BUYER_KINDS (tier "business") in the frontend's lib/buyerKinds.ts.
const BUSINESS_KINDS = ["restaurant", "processor", "coop"];
export function buyerDocsMissing(user: Pick<User, "profile" | "buyerType">): boolean {
  const buyer = (user.profile as { buyer?: { kind?: string; requirements?: Record<string, unknown> } } | null)?.buyer;
  const r = buyer?.requirements ?? {};
  const has = (k: string) => typeof r[k] === "string" && (r[k] as string).trim().length > 0;
  const kind = buyer?.kind ?? user.buyerType ?? "";
  return !(has("proof") && has("number") && has("issuer") && (!BUSINESS_KINDS.includes(kind) || has("regNo")));
}

export type AccessBlock = { error: string; code: string; verificationStatus?: User["verificationStatus"] };

const WAITING: Record<User["verificationStatus"], string> = {
  NOT_SUBMITTED: "Send your proof first. An admin must approve you before you can connect with buyers.",
  PENDING: "Your application is waiting for admin approval.",
  NEEDS_CORRECTION: "An admin asked for a correction. Please update your details and send them again.",
  REJECTED: "Your application was not approved. Check the note and apply again.",
  APPROVED: "",
};

// Marketplace = offers, needs, buyer matching, orders. Logging catches does NOT need approval.
// Returns null when the person may use it, otherwise what to tell them (send with HTTP 403).
export function marketplaceBlock(u: Gate | null | undefined): AccessBlock | null {
  if (!u) return { error: "Account not available", code: "ACCOUNT_UNAVAILABLE" };
  if (u.status === "SUSPENDED") return { error: "This account is suspended", code: "ACCOUNT_SUSPENDED" };
  if (u.verificationStatus !== "APPROVED") {
    return { error: WAITING[u.verificationStatus], code: "VERIFICATION_REQUIRED", verificationStatus: u.verificationStatus };
  }
  if (u.status !== "ACTIVE") return { error: "Account not active", code: "ACCOUNT_INACTIVE" };
  return null;
}