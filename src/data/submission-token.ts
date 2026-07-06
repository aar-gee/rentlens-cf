import { newShortID } from "../lib/id";

export type SubmissionTokenStatus =
  | { kind: "fresh" }
  | { kind: "consumed"; submissionId: string }
  | { kind: "missing" };

export type SubmissionTokenStore = {
  create: () => Promise<string>;
  status: (token: string) => Promise<SubmissionTokenStatus>;
  consume: (token: string, submissionId: string) => Promise<boolean>;
};

export async function createSubmissionToken(db: D1Database): Promise<string> {
  const token = `subtok_${newShortID()}${newShortID()}`;
  await db.prepare(`INSERT INTO submission_tokens (token) VALUES (?)`).bind(token).run();
  return token;
}

export async function getSubmissionTokenStatus(db: D1Database, token: string): Promise<SubmissionTokenStatus> {
  if (token === "") return { kind: "missing" };
  const row = await db
    .prepare(`SELECT consumed_at, submission_id FROM submission_tokens WHERE token = ?`)
    .bind(token)
    .first<{ consumed_at: string | null; submission_id: string | null }>();
  if (!row) return { kind: "missing" };
  if (row.consumed_at && row.submission_id) return { kind: "consumed", submissionId: row.submission_id };
  return { kind: "fresh" };
}

export async function consumeSubmissionToken(db: D1Database, token: string, submissionId: string): Promise<boolean> {
  if (token === "" || submissionId === "") return false;
  const res = await db
    .prepare(
      `UPDATE submission_tokens
          SET consumed_at = datetime('now'), submission_id = ?
        WHERE token = ? AND consumed_at IS NULL AND submission_id IS NULL`,
    )
    .bind(submissionId, token)
    .run();
  return (res.meta?.changes ?? 0) === 1;
}

export function submissionTokenStore(db: D1Database): SubmissionTokenStore {
  return {
    create: () => createSubmissionToken(db),
    status: (token) => getSubmissionTokenStatus(db, token),
    consume: (token, submissionId) => consumeSubmissionToken(db, token, submissionId),
  };
}
