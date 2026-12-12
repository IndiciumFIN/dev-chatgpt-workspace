/** BL-014: independent human review validation candidate.
 *  Requires a verified receipt from a trusted repository. */
export type HumanReviewReceipt = {
  id: string;
  workOrderId: string;
  workOrderVersion: number;
  reviewerId: string;
  authorId: string;
  decision: "APPROVED" | "REJECTED";
  contentHash: string;
  expiresAt: string;
  revokedAt: string | null;
};

const nonBlank = (value: unknown): value is string =>
  typeof value === "string" && value.trim().length > 0;

export async function validateHumanReview(
  input: { receiptId: string; workOrderId: string; workOrderVersion: number; contentHash: string; expectedAuthorId: string },
  repository: { findVerifiedReceipt(id: string): Promise<HumanReviewReceipt | null>; hasReviewPermission(reviewerId: string, workOrderId: string): Promise<boolean> },
) {
  if (!nonBlank(input?.receiptId) || !nonBlank(input.workOrderId) || !nonBlank(input.expectedAuthorId) ||
      !Number.isSafeInteger(input.workOrderVersion) || input.workOrderVersion < 1 ||
      typeof input.contentHash !== "string" || !/^[a-f0-9]{64}$/.test(input.contentHash)) {
    return { passed: false, reason: "invalid-review-request" };
  }
  try {
    const receipt = await repository.findVerifiedReceipt(input.receiptId);
    if (!receipt) return { passed: false, reason: "receipt-not-found" };
    const expiration = Date.parse(receipt.expiresAt);
    const valid =
      receipt.id === input.receiptId &&
      nonBlank(receipt.reviewerId) &&
      nonBlank(receipt.authorId) &&
      receipt.workOrderId === input.workOrderId &&
      receipt.workOrderVersion === input.workOrderVersion &&
      receipt.contentHash === input.contentHash &&
      receipt.authorId === input.expectedAuthorId &&
      receipt.reviewerId !== receipt.authorId &&
      receipt.decision === "APPROVED" &&
      receipt.revokedAt === null &&
      Number.isFinite(expiration) &&
      expiration > Date.now();
    if (!valid) return { passed: false, reason: "invalid-independent-review" };
    const authorized = await repository.hasReviewPermission(receipt.reviewerId, receipt.workOrderId);
    return { passed: authorized === true, evidenceRef: authorized === true ? receipt.id : undefined, reason: authorized === true ? undefined : "reviewer-not-authorized" };
  } catch {
    return { passed: false, reason: "review-verification-failed-closed" };
  }
}
