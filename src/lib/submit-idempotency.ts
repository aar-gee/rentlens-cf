import type { Submission } from "../data/submission";
import type { SubmissionTokenStore } from "../data/submission-token";
import { consumeSubmissionToken, getSubmissionTokenStatus } from "../data/submission-token";

export type SubmitReplay = { kind: "replay"; submissionId: string } | { kind: "fresh" };

export async function checkSubmitReplay(db: D1Database, token: string): Promise<SubmitReplay> {
  const status = await getSubmissionTokenStatus(db, token);
  if (status.kind === "consumed") return { kind: "replay", submissionId: status.submissionId };
  return { kind: "fresh" };
}

export async function finalizeSubmissionToken(db: D1Database, token: string, sub: Submission): Promise<void> {
  if (token === "") return;
  await consumeSubmissionToken(db, token, sub.id);
}

export async function checkSubmitReplayWithStore(store: SubmissionTokenStore, token: string): Promise<SubmitReplay> {
  const status = await store.status(token);
  if (status.kind === "consumed") return { kind: "replay", submissionId: status.submissionId };
  return { kind: "fresh" };
}

export async function finalizeSubmissionTokenWithStore(
  store: SubmissionTokenStore,
  token: string,
  sub: Pick<Submission, "id">,
): Promise<void> {
  if (token === "") return;
  await store.consume(token, sub.id);
}
