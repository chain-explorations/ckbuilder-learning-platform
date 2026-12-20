import pg from "pg";
import { randomUUID } from "node:crypto";
import { getExercise, exercises, publicExercise } from "./curriculum";
import {
  hashToken,
  sessionToken,
  verifyChallenge,
  type Challenge,
} from "./auth";
import { masteryState, nextActivity, xpFor, diagnosticNext } from "./learning";
import type { Evidence } from "./types";
import type { ccc } from "@ckb-ccc/shell";
export class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}
export class Store {
  constructor(public pool: pg.Pool) {}
  async tx<T>(fn: (db: pg.PoolClient) => Promise<T>) {
    const db = await this.pool.connect();
    try {
      await db.query("BEGIN");
      const v = await fn(db);
      await db.query("COMMIT");
      return v;
    } catch (e) {
      await db.query("ROLLBACK");
      throw e;
    } finally {
      db.release();
    }
  }
  async challenge(c: Challenge) {
    await this.pool.query(
      "INSERT INTO challenges(id,payload,expires_at) VALUES($1,$2,$3)",
      [c.id, c, new Date(c.expiresAt)],
    );
  }
  async login(id: string, signature: ccc.Signature, origin: string) {
    return this.tx(async (db) => {
      const row = (
        await db.query("SELECT * FROM challenges WHERE id=$1 FOR UPDATE", [id])
      ).rows[0];
      if (
        !row ||
        !(await verifyChallenge(
          { ...row.payload, used: row.used },
          signature,
          origin,
        ))
      )
        throw new HttpError(
          401,
          "This wallet proof is invalid, expired or already used.",
        );
      await db.query("UPDATE challenges SET used=true WHERE id=$1", [id]);
      const user = (
        await db.query(
          `INSERT INTO users(id,identity,sign_type,alias) VALUES($1,$2,$3,$4) ON CONFLICT(identity,sign_type) DO UPDATE SET identity=EXCLUDED.identity RETURNING id`,
          [
            randomUUID(),
            signature.identity,
            signature.signType,
            "Builder " + randomUUID().slice(0, 5),
          ],
        )
      ).rows[0];
      const token = sessionToken();
      await db.query(
        "INSERT INTO sessions(token_hash,user_id,expires_at) VALUES($1,$2,now()+interval '7 days')",
        [hashToken(token), user.id],
      );
      return { token, userId: user.id };
    });
  }
  async session(token: string) {
    return (
      (
        await this.pool.query(
          "SELECT u.* FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.token_hash=$1 AND s.expires_at>now()",
          [hashToken(token)],
        )
      ).rows[0] || null
    );
  }
  async logout(token: string) {
    await this.pool.query("DELETE FROM sessions WHERE token_hash=$1", [
      hashToken(token),
    ]);
  }
  async updateProfile(
    id: string,
    p: {
      alias?: string;
      leaderboard?: boolean;
      background?: string;
      goal?: string;
      minutes?: number;
      onboarded?: boolean;
    },
  ) {
    await this.pool.query(
      `UPDATE users SET alias=coalesce($2,alias),leaderboard=coalesce($3,leaderboard),background=coalesce($4,background),goal=coalesce($5,goal),minutes=coalesce($6,minutes),onboarded=coalesce($7,onboarded) WHERE id=$1`,
      [
        id,
        p.alias,
        p.leaderboard,
        p.background,
        p.goal,
        p.minutes,
        p.onboarded,
      ],
    );
  }
  async profile(id: string) {
    const u = (
      await this.pool.query(
        "SELECT id,alias,background,goal,minutes,leaderboard,onboarded,created_at FROM users WHERE id=$1",
        [id],
      )
    ).rows[0];
    const attempts = (
      await this.pool.query(
        "SELECT exercise_id,passed,assisted,concepts,created_at,feedback FROM attempts WHERE user_id=$1 ORDER BY created_at",
        [id],
      )
    ).rows;
    const evidence: Evidence[] = attempts
      .filter((a) => a.feedback?.mode !== "reflection")
      .flatMap((a) =>
        a.concepts.map((concept: string) => ({
          exerciseId: a.exercise_id,
          concept,
          passed: a.passed,
          assisted: a.assisted,
          hints: a.feedback?.hintLevel || 0,
          at: a.created_at.toISOString(),
        })),
      );
    const completed = [
      ...new Set(
        attempts
          .filter(
            (a) =>
              (a.passed && !a.assisted) || a.feedback?.mode === "reflection",
          )
          .flatMap((a) => [
            a.exercise_id,
            a.exercise_id.replace(/-retry$/, ""),
          ]),
      ),
    ] as string[];
    const xp = Number(
      (
        await this.pool.query(
          "SELECT coalesce(sum(points),0) xp FROM xp_events WHERE user_id=$1",
          [id],
        )
      ).rows[0].xp,
    );
    const diagnostic =
      u.onboarded && !completed.includes("m1-11")
        ? diagnosticNext(
            evidence,
            attempts.map((a) => a.exercise_id),
          )
        : null;
    const activity =
      diagnostic ||
      nextActivity(evidence, completed, Date.now(), {
        background: u.background,
        goal: u.goal,
        minutes: u.minutes,
      });
    const skills = [...new Set(exercises.flatMap((e) => e.concepts))].map(
      (concept) => ({
        concept,
        state: masteryState(evidence.filter((e) => e.concept === concept)),
      }),
    );
    const receipts = (
      await this.pool.query(
        "SELECT network,tx_hash,block_number,value,created_at FROM chain_receipts WHERE user_id=$1 ORDER BY created_at DESC LIMIT 20",
        [id],
      )
    ).rows;
    const verifiedWork = attempts
      .filter((a) => a.passed && !a.assisted && !a.feedback?.hintLevel && a.feedback?.mode !== "reflection")
      .filter((a, index, all) => all.findIndex((other) => other.exercise_id === a.exercise_id) === index)
      .map((a) => ({
        exerciseId: a.exercise_id,
        title: getExercise(a.exercise_id)?.title || a.exercise_id,
        mode: a.feedback?.mode || "objective",
        at: a.created_at.toISOString(),
      }));
    const days = new Set(
      attempts
        .filter((a) => a.passed)
        .map((a) => a.created_at.toISOString().slice(0, 10)),
    );
    let streak = 0;
    const day = new Date();
    if (!days.has(day.toISOString().slice(0, 10)))
      day.setUTCDate(day.getUTCDate() - 1);
    while (days.has(day.toISOString().slice(0, 10))) {
      streak++;
      day.setUTCDate(day.getUTCDate() - 1);
    }
    return {
      ...u,
      xp,
      level: Math.floor(xp / 300) + 1,
      streak,
      completed,
      skills,
      portfolio: { verifiedWork, receipts },
      recent: attempts.slice(-8).reverse(),
      next: {
        exercise: publicExercise(activity.exercise),
        reason: activity.reason,
      },
      badges: [
        ...(xp >= 30 ? ["First steps"] : []),
        ...(completed.includes("m1-11") ? ["Cell thinker"] : []),
        ...(completed.includes("m5-11") ? ["Script builder"] : []),
      ],
    };
  }
  async workspace(user: string, id: string) {
    return (
      (
        await this.pool.query(
          "SELECT files,revision,updated_at FROM workspaces WHERE user_id=$1 AND id=$2",
          [user, id],
        )
      ).rows[0] || null
    );
  }
  async saveWorkspace(
    user: string,
    id: string,
    files: Record<string, string>,
    revision: number,
  ) {
    const result = await this.pool.query(
      `INSERT INTO workspaces(user_id,id,files,revision) SELECT $1,$2,$3,1 WHERE $4=0 ON CONFLICT(user_id,id) DO NOTHING RETURNING revision`,
      [user, id, files, revision],
    );
    if (result.rowCount) return result.rows[0];
    const updated = await this.pool.query(
      "UPDATE workspaces SET files=$3,revision=revision+1,updated_at=now() WHERE user_id=$1 AND id=$2 AND revision=$4 RETURNING revision",
      [user, id, files, revision],
    );
    if (!updated.rowCount)
      throw new HttpError(
        409,
        "Workspace changed in another tab. Reload before saving.",
      );
    return updated.rows[0];
  }
  async assist(user: string, id: string, revealed = false) {
    return this.tx(async (db) => {
      await db.query("SELECT id FROM users WHERE id=$1 FOR UPDATE", [user]);
      return (
        await db.query(
          `INSERT INTO assistance(user_id,exercise_id,level,revealed) VALUES($1,$2,1,$3) ON CONFLICT(user_id,exercise_id) DO UPDATE SET level=assistance.level+1,revealed=assistance.revealed OR EXCLUDED.revealed RETURNING *`,
          [user, id, revealed],
        )
      ).rows[0];
    });
  }
  async recordResult(
    user: string,
    exerciseId: string,
    id: string,
    passed: boolean,
    feedback: unknown,
  ) {
    return this.tx(async (db) => {
      await db.query("SELECT id FROM users WHERE id=$1 FOR UPDATE", [user]);
      return this.resultInTx(db, user, exerciseId, id, passed, feedback);
    });
  }
  async resultInTx(
    db: pg.PoolClient,
    user: string,
    exerciseId: string,
    id: string,
    passed: boolean,
    feedback: unknown,
  ) {
    const e = getExercise(exerciseId);
    if (!e) throw new HttpError(404, "Exercise not found");
    const help = (
      await db.query(
        "SELECT * FROM assistance WHERE user_id=$1 AND exercise_id=$2",
        [user, exerciseId],
      )
    ).rows[0];
    const assisted = !!help?.revealed;
    const inserted = await db.query(
      "INSERT INTO attempts(id,user_id,exercise_id,version,passed,assisted,concepts,feedback) VALUES($1,$2,$3,$4,$5,$6,$7,$8) ON CONFLICT(id) DO NOTHING RETURNING id",
      [
        id,
        user,
        exerciseId,
        e.version,
        passed,
        assisted,
        JSON.stringify(e.concepts),
        JSON.stringify({
          ...(feedback as Record<string, unknown>),
          hintLevel: help?.level || 0,
        }),
      ],
    );
    const points = xpFor(
      e.variantOf ? getExercise(e.variantOf)!.kind : e.kind,
      passed,
      assisted,
    );
    let awarded = 0;
    if (inserted.rowCount && points) {
      const result = await db.query(
        "INSERT INTO xp_events(id,user_id,award_key,points,attempt_id) VALUES($1,$2,$3,$4,$5) ON CONFLICT(user_id,award_key) DO NOTHING RETURNING points",
        [randomUUID(), user, e.variantOf || e.id, points, id],
      );
      awarded = result.rows[0]?.points || 0;
    }
    return { passed, assisted, awarded };
  }
  async rate(user: string, kind: string, limit: number, minutes = 60) {
    return this.tx(async (db) => {
      await db.query("SELECT pg_advisory_xact_lock(hashtext($1))", [
        user + kind,
      ]);
      const n = (
        await db.query(
          "SELECT count(*) FROM service_events WHERE user_id=$1 AND kind=$2 AND created_at>now()-make_interval(mins=>$3)",
          [user, kind, minutes],
        )
      ).rows[0].count;
      if (Number(n) >= limit)
        throw new HttpError(
          429,
          "Practice service quota reached. Please try again later.",
        );
      await db.query(
        "INSERT INTO service_events(id,user_id,kind) VALUES($1,$2,$3)",
        [randomUUID(), user, kind],
      );
    });
  }
  async queue(
    user: string,
    exerciseId: string,
    files: Record<string, string>,
    requestKey: string,
    kind = "submit",
  ) {
    const e = getExercise(exerciseId);
    if (!e || !["code", "checkpoint"].includes(e.kind))
      throw new HttpError(400, "Choose a coding exercise");
    const healthy = (
      await this.pool.query(
        "SELECT id FROM worker_health WHERE heartbeat>now()-interval '45 seconds' AND runtime='runsc' LIMIT 1",
      )
    ).rowCount;
    if (!healthy)
      throw new HttpError(
        503,
        "The isolated grader is offline. Your code can still be saved and previewed.",
      );
    return this.tx(async (db) => {
      await db.query("SELECT id FROM users WHERE id=$1 FOR UPDATE", [user]);
      const previous = (
        await db.query(
          "SELECT id,status FROM jobs WHERE user_id=$1 AND request_key=$2",
          [user, requestKey],
        )
      ).rows[0];
      if (previous) return previous;
      if (
        (
          await db.query(
            "SELECT id FROM jobs WHERE user_id=$1 AND status IN ('queued','running')",
            [user],
          )
        ).rowCount
      )
        throw new HttpError(429, "Wait for your current run to finish.");
      const id = randomUUID();
      await db.query(
        "INSERT INTO jobs(id,user_id,exercise_id,request_key,files,kind) VALUES($1,$2,$3,$4,$5,$6)",
        [id, user, exerciseId, requestKey, files, kind],
      );
      return { id, status: "queued" };
    });
  }
  async finishJob(id: string, passed: boolean, result: unknown, error = false) {
    await this.tx(async (db) => {
      const job = (
        await db.query("SELECT * FROM jobs WHERE id=$1 FOR UPDATE", [id])
      ).rows[0];
      if (!job || job.status !== "running") return;
      await db.query("SELECT id FROM users WHERE id=$1 FOR UPDATE", [
        job.user_id,
      ]);
      const award =
        !error && job.kind === "submit"
          ? await this.resultInTx(
              db,
              job.user_id,
              job.exercise_id,
              id,
              passed,
              result,
            )
          : { awarded: 0 };
      await db.query("UPDATE jobs SET status=$2,result=$3 WHERE id=$1", [
        id,
        error ? "error" : passed ? "passed" : "failed",
        JSON.stringify({ ...(result as object), ...award }),
      ]);
    });
  }
  async leaderboard(weekly: boolean) {
    return (
      await this.pool.query(
        `SELECT u.id,u.alias,coalesce(sum(x.points),0)::integer xp FROM users u LEFT JOIN xp_events x ON x.user_id=u.id ${weekly ? "AND x.created_at>=date_trunc('week',now() AT TIME ZONE 'UTC') AT TIME ZONE 'UTC'" : ""} WHERE u.leaderboard=true GROUP BY u.id ORDER BY xp DESC,u.alias LIMIT 100`,
      )
    ).rows;
  }
  async createSquad(user: string, name: string, goal: number) {
    const id = randomUUID(),
      invite = sessionToken();
    await this.tx(async (db) => {
      await db.query(
        "INSERT INTO squads(id,owner_id,name,invite_hash,weekly_goal) VALUES($1,$2,$3,$4,$5)",
        [id, user, name, hashToken(invite), goal],
      );
      await db.query(
        "INSERT INTO memberships(squad_id,user_id) VALUES($1,$2)",
        [id, user],
      );
    });
    return { id, invite };
  }
  async joinSquad(user: string, invite: string) {
    return this.tx(async (db) => {
      const squad = (
        await db.query("SELECT * FROM squads WHERE invite_hash=$1 FOR UPDATE", [
          hashToken(invite),
        ])
      ).rows[0];
      if (!squad) throw new HttpError(404, "Invite not found");
      if (
        (
          await db.query(
            "SELECT 1 FROM memberships WHERE squad_id=$1 AND user_id=$2",
            [squad.id, user],
          )
        ).rowCount
      )
        return { id: squad.id };
      const count = Number(
        (
          await db.query("SELECT count(*) FROM memberships WHERE squad_id=$1", [
            squad.id,
          ])
        ).rows[0].count,
      );
      if (count >= 8)
        throw new HttpError(409, "This squad already has eight learners.");
      await db.query(
        "INSERT INTO memberships(squad_id,user_id) VALUES($1,$2)",
        [squad.id, user],
      );
      return { id: squad.id };
    });
  }
  async member(user: string, squad: string) {
    if (
      !(
        await this.pool.query(
          "SELECT 1 FROM memberships WHERE squad_id=$1 AND user_id=$2",
          [squad, user],
        )
      ).rowCount
    )
      throw new HttpError(403, "Squad membership required");
  }
  async removeMember(user: string, squad: string, target: string) {
    const s = (
      await this.pool.query("SELECT owner_id FROM squads WHERE id=$1", [squad])
    ).rows[0];
    if (s?.owner_id !== user)
      throw new HttpError(403, "Only the owner can remove members");
    if (target === user)
      throw new HttpError(400, "The owner cannot remove themselves");
    await this.pool.query(
      "DELETE FROM memberships WHERE squad_id=$1 AND user_id=$2",
      [squad, target],
    );
  }
  async squads(user: string) {
    const rows = (
      await this.pool.query(
        "SELECT s.id,s.name,s.owner_id,s.weekly_goal,m.share_progress FROM squads s JOIN memberships m ON m.squad_id=s.id WHERE m.user_id=$1",
        [user],
      )
    ).rows;
    for (const s of rows) {
      s.members = (
        await this.pool.query(
          `SELECT u.id,u.alias,m.share_progress,CASE WHEN m.share_progress THEN (SELECT coalesce(sum(points),0)::integer FROM xp_events WHERE user_id=u.id) ELSE NULL END xp,CASE WHEN m.share_progress THEN (SELECT count(DISTINCT exercise_id)::integer FROM attempts WHERE user_id=u.id AND passed AND NOT assisted AND created_at>=date_trunc('week',now())) ELSE NULL END weekly_completed FROM memberships m JOIN users u ON u.id=m.user_id WHERE m.squad_id=$1 ORDER BY m.joined_at`,
          [s.id],
        )
      ).rows;
      s.reflections = (
        await this.pool.query(
          "SELECT r.id,r.body,u.alias,r.created_at FROM reflections r JOIN users u ON u.id=r.user_id WHERE r.squad_id=$1 ORDER BY r.created_at DESC LIMIT 20",
          [s.id],
        )
      ).rows;
    }
    return rows;
  }
}
let store: Store | undefined;
export function getStore() {
  if (!process.env.DATABASE_URL)
    throw new HttpError(
      503,
      "Database is not configured. Set DATABASE_URL and run the migration.",
    );
  return (store ??= new Store(
    new pg.Pool({ connectionString: process.env.DATABASE_URL, max: 10 }),
  ));
}
