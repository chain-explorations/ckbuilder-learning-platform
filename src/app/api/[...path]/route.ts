import { NextRequest, NextResponse } from "next/server";
import { z, ZodError } from "zod";
import { randomUUID, randomBytes } from "node:crypto";
import { ccc } from "@ckb-ccc/shell";
import { buildChallenge } from "@/lib/auth";
import {
  curriculum,
  getExercise,
  publicExercise,
  gradeObjective,
} from "@/lib/curriculum";
import { getStore, HttpError } from "@/lib/store";
import { assertOrigin, filesSchema, idSchema } from "@/lib/validation";
import { tutor } from "@/lib/tutor";
import { learningInsight } from "@/lib/learning-insight";
import { discussionPosts, createDiscussionPost } from "@/lib/squad-discussion";
import { promotedLesson } from "@/lib/knowledge-promotion";
import {
  myCard,
  saveDraft,
  submitCard,
  publishedCards,
  withdrawCard,
} from "@/lib/knowledge";
import { counterTransaction, deployment } from "@/lib/devnet";
import {
  myPortfolio,
  publicPortfolio,
  publishPortfolio,
  withdrawPortfolio,
  verifiedCapstoneSource,
} from "@/lib/portfolio";
import { currentBuilderChallenge, myBuilderEntries, saveBuilderEntry } from "@/lib/builder-challenges";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const cookie =
  process.env.NODE_ENV === "production"
    ? "__Host-ckbuilder"
    : "ckbuilder-session";
const json = (data: unknown, status = 200) =>
  NextResponse.json(data, { status, headers: { "Cache-Control": "no-store" } });
const origin = () => process.env.APP_ORIGIN || "http://localhost:3026";
async function handle(
  req: NextRequest,
  context: { params: Promise<{ path: string[] }> },
) {
  try {
    const path = (await context.params).path.join("/"),
      url = new URL(req.url),
      post = req.method === "POST";
    if (post) assertOrigin(req.headers.get("origin"), origin());
    let body: Record<string, unknown> = {};
    if (post) {
      if (Number(req.headers.get("content-length") || 0) > 600000)
        throw new HttpError(413, "Request too large");
      const raw = await req.text();
      if (raw.length > 600000) throw new HttpError(413, "Request too large");
      try {
        body = JSON.parse(raw);
      } catch {
        throw new HttpError(400, "Expected JSON");
      }
    }
    if (path === "curriculum" && !post)
      return json(
        curriculum.map((m) => ({
          ...m,
          exercises: m.exercises.map(publicExercise),
          checkpoint: publicExercise(m.checkpoint),
        })),
      );
    if (path === "exercise" && !post) {
      const e = getExercise(idSchema.parse(url.searchParams.get("id")));
      if (!e) throw new HttpError(404, "Exercise not found");
      return json(publicExercise(e));
    }
    if (path === "builder-challenge/current" && !post)
      return json(currentBuilderChallenge());
    const store = getStore(),
      token = req.cookies.get(cookie)?.value || "";
    if (path.startsWith("portfolio/public/") && !post) {
      const id = z.uuid().parse(path.slice("portfolio/public/".length));
      const portfolio = await publicPortfolio(store.pool, id);
      if (!portfolio) throw new HttpError(404, "Project not found");
      return json(portfolio);
    }
    if (path === "auth/challenge" && post) {
      const p = z
        .object({
          identity: z.string().min(1).max(500),
          signType: z.enum([
            ccc.SignerSignType.CkbSecp256k1,
            ccc.SignerSignType.JoyId,
          ]),
        })
        .parse(body);
      // Global rolling cap is backed by PostgreSQL, including across app instances.
      const n = Number(
        (
          await store.pool.query(
            "SELECT count(*) FROM challenges WHERE expires_at>now()-interval '1 minute'",
          )
        ).rows[0].count,
      );
      if (n > 500) throw new HttpError(429, "Please retry sign-in shortly.");
      const c = buildChallenge(p.identity, p.signType, origin());
      await store.challenge(c);
      return json(c);
    }
    if (path === "auth/verify" && post) {
      const p = z
        .object({
          id: z.uuid(),
          signature: z.object({
            signature: z.string().max(20000),
            identity: z.string().max(500),
            signType: z.enum([
              ccc.SignerSignType.CkbSecp256k1,
              ccc.SignerSignType.JoyId,
            ]),
          }),
        })
        .parse(body);
      const login = await store.login(
        p.id,
        p.signature as ccc.Signature,
        origin(),
      );
      const res = json({ ok: true });
      res.cookies.set(cookie, login.token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "strict",
        path: "/",
        maxAge: 604800,
      });
      return res;
    }
    if (path === "knowledge/lesson" && !post) {
      const id = idSchema.parse(url.searchParams.get("exerciseId"));
      return json(await promotedLesson(store.pool, id));
    }
    if (path === "knowledge/library" && !post)
      return json(
        await publishedCards(
          store.pool,
          url.searchParams.get("concept") || undefined,
        ),
      );
    if (path === "leaderboard" && !post)
      return json(
        await store.leaderboard(url.searchParams.get("period") !== "all"),
      );
    const user = token ? await store.session(token) : null;
    if (path === "session" && !post)
      return json(
        user
          ? {
              authenticated: true,
              profile: await store.profile(user.id),
              identity: user.identity,
              signType: user.sign_type,
            }
          : { authenticated: false },
      );
    if (!user)
      throw new HttpError(
        401,
        "Connect your wallet and sign in to save progress.",
      );
    if (post) await store.rate(user.id, "mutation", 120, 1);
    if (path === "portfolio/mine" && !post)
      return json(await myPortfolio(store.pool, user.id));
    if (path === "portfolio/source" && !post)
      return json(await verifiedCapstoneSource(store.pool, user.id));
    if (path === "portfolio/publish" && post) {
      const p = z.object({
        title: z.string().trim().min(4).max(100),
        explanation: z.string().trim().min(80).max(2000),
        showAlias: z.boolean(),
      }).parse(body);
      return json(await publishPortfolio(store.pool, user.id, p.title, p.explanation, p.showAlias));
    }
    if (path === "portfolio/withdraw" && post) {
      await withdrawPortfolio(store.pool, user.id);
      return json({ ok: true });
    }
    if (path === "builder-challenge/mine" && !post)
      return json(await myBuilderEntries(store.pool, user.id));
    if (path === "builder-challenge/submit" && post) {
      const p = z.object({
        challengeId: z.string().min(1).max(60),
        reflection: z.string().trim().min(80).max(2000),
        artifactUrl: z.union([
          z.literal(""),
          z.url().max(500).refine((value) => {
            const link = new URL(value);
            return link.protocol === "https:" && !link.username && !link.password;
          }),
        ]),
      }).parse(body);
      return json(await saveBuilderEntry(store.pool, user.id, p.challengeId, p.reflection, p.artifactUrl || null));
    }
    if (path === "auth/logout" && post) {
      await store.logout(token);
      const res = json({ ok: true });
      res.cookies.set(cookie, "", {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        path: "/",
        sameSite: "strict",
        maxAge: 0,
      });
      return res;
    }
    if (path === "profile" && post) {
      const p = z
        .object({
          alias: z.string().trim().min(2).max(40).optional(),
          leaderboard: z.boolean().optional(),
          background: z.string().trim().min(1).max(120).optional(),
          goal: z.string().max(120).optional(),
          minutes: z.number().int().min(5).max(120).optional(),
          onboarded: z.boolean().optional(),
        })
        .parse(body);
      await store.updateProfile(user.id, p);
      return json(await store.profile(user.id));
    }
    if (path === "knowledge/mine" && !post) {
      const id = idSchema.parse(url.searchParams.get("exerciseId"));
      return json(await myCard(store.pool, user.id, id));
    }
    if (path === "knowledge/draft" && post) {
      const p = z
        .object({
          exerciseId: idSchema,
          body: z.string().trim().min(80).max(2000),
          showAlias: z.boolean().default(false),
        })
        .parse(body);
      await store.rate(user.id, "knowledge-draft", 20, 1440);
      return json(
        await saveDraft(store.pool, user.id, p.exerciseId, p.body, p.showAlias),
      );
    }
    if (path === "knowledge/submit" && post) {
      const id = z.object({ exerciseId: idSchema }).parse(body).exerciseId;
      return json(await submitCard(store.pool, user.id, id));
    }
    if (path === "knowledge/withdraw" && post) {
      const id = z.object({ exerciseId: idSchema }).parse(body).exerciseId;
      return json(await withdrawCard(store.pool, user.id, id));
    }
    if (path === "progress" && !post) return json(await store.profile(user.id));
    if (path === "next" && !post)
      return json((await store.profile(user.id)).next);
    if (path === "workspace" && !post)
      return json(
        await store.workspace(
          user.id,
          z.string().max(80).parse(url.searchParams.get("id")),
        ),
      );
    if (path === "workspace" && post) {
      const p = z
        .object({
          id: z.string().min(1).max(80),
          files: filesSchema,
          revision: z.number().int().min(0),
        })
        .parse(body);
      return json(
        await store.saveWorkspace(user.id, p.id, p.files, p.revision),
      );
    }
    if (path === "answer" && post) {
      const p = z
        .object({
          exerciseId: idSchema,
          answer: z.string().max(10000),
          requestKey: z.uuid(),
        })
        .parse(body);
      const e = getExercise(p.exerciseId)!;
      if (e.kind === "explain") {
        await store.recordResult(user.id, e.id, p.requestKey, false, {
          mode: "reflection",
          text: p.answer,
          feedback:
            "Saved for reflection. Explanations receive coaching, not competitive XP.",
        });
        return json({
          passed: false,
          awarded: 0,
          feedback: "Reflection saved. Ask the tutor to review your reasoning.",
        });
      }
      if (e.kind !== "quiz")
        throw new HttpError(
          400,
          "Code must be submitted to the isolated grader",
        );
      const grade = gradeObjective(e, p.answer);
      return json({
        ...grade,
        ...(await store.recordResult(
          user.id,
          e.id,
          p.requestKey,
          grade.passed,
          { ...grade, selected: p.answer },
        )),
      });
    }
    if (path === "hint" && post) {
      const p = z
        .object({ exerciseId: idSchema, reveal: z.boolean().default(false) })
        .parse(body);
      const e = getExercise(p.exerciseId)!;
      const h = await store.assist(user.id, e.id, p.reveal);
      return json({
        text: p.reveal
          ? e.solution
          : e.hints[Math.min(h.level - 1, e.hints.length - 1)],
        revealed: h.revealed,
      });
    }
    if (path === "submit" && post) {
      const p = z
        .object({
          exerciseId: idSchema,
          files: filesSchema,
          requestKey: z.uuid(),
          kind: z.enum(["run", "submit"]).default("submit"),
        })
        .parse(body);
      await store.rate(user.id, "code", 60);
      return json(
        await store.queue(user.id, p.exerciseId, p.files, p.requestKey, p.kind),
        202,
      );
    }
    if (path === "job" && !post) {
      const id = z.uuid().parse(url.searchParams.get("id"));
      const job = (
        await store.pool.query(
          "SELECT id,status,result,created_at FROM jobs WHERE id=$1 AND user_id=$2",
          [id, user.id],
        )
      ).rows[0];
      if (!job) throw new HttpError(404, "Run not found");
      return json(job);
    }
    if (path === "learning/insight" && !post) {
      const id = idSchema.parse(url.searchParams.get("exerciseId"));
      const exercise = getExercise(id);
      if (!exercise) throw new HttpError(404, "Exercise not found");
      const attempt = (
        await store.pool.query(
          "SELECT passed,assisted,created_at,feedback FROM attempts WHERE user_id=$1 AND exercise_id=$2 AND feedback->>'mode' IS DISTINCT FROM 'reflection' ORDER BY created_at DESC LIMIT 1",
          [user.id, id],
        )
      ).rows[0];
      return json(learningInsight(exercise, attempt));
    }
    if (path === "tutor" && !post) {
      const id = idSchema.parse(url.searchParams.get("exerciseId"));
      return json(
        (
          await store.pool.query(
            "SELECT role,content AS text FROM (SELECT role,content,created_at FROM tutor_messages WHERE user_id=$1 AND exercise_id=$2 ORDER BY created_at DESC LIMIT 30) history ORDER BY created_at",
            [user.id, id],
          )
        ).rows,
      );
    }
    if (path === "tutor" && post) {
      const p = z
        .object({
          exerciseId: idSchema,
          message: z.string().min(1).max(4000),
          files: filesSchema,
        })
        .parse(body);
      await store.rate(user.id, "tutor", 30);
      return tutor(store, user.id, p.exerciseId, p.message, p.files);
    }
    if (path === "integration/testnet-challenge" && post) {
      const project = (
        await store.pool.query(
          "SELECT value FROM counter_projects WHERE user_id=$1",
          [user.id],
        )
      ).rows[0];
      if (!project || BigInt(project.value) < 1n)
        throw new HttpError(400, "Complete the devnet increment first.");
      const marker = "0x" + randomBytes(32).toString("hex");
      await store.pool.query(
        "INSERT INTO service_events(id,user_id,kind,metadata) VALUES($1,$2,'testnet-marker',$3)",
        [randomUUID(), user.id, { marker }],
      );
      return json({ marker });
    }
    if (path === "integration/testnet-receipt" && post) {
      const txHash = z
        .string()
        .regex(/^0x[0-9a-fA-F]{64}$/)
        .parse(body.txHash);
      const markers = (
        await store.pool.query(
          "SELECT metadata->>'marker' marker FROM service_events WHERE user_id=$1 AND kind='testnet-marker' AND created_at>now()-interval '1 hour'",
          [user.id],
        )
      ).rows.map((r) => r.marker);
      const client = new ccc.ClientPublicTestnet();
      const receipt = await client.getTransaction(txHash);
      if (
        receipt?.status !== "committed" ||
        !receipt.transaction.outputsData.some((data) => markers.includes(data))
      )
        throw new HttpError(
          400,
          "No committed testnet transaction with your recent completion marker was found.",
        );
      await store.pool.query(
        "INSERT INTO chain_receipts(id,user_id,network,tx_hash,block_number) VALUES($1,$2,'testnet',$3,$4) ON CONFLICT(network,tx_hash) DO NOTHING",
        [randomUUID(), user.id, txHash, receipt.blockNumber?.toString()],
      );
      return json({ confirmed: true });
    }
    if (path === "integration" && !post) {
      let ready = false;
      try {
        if (process.env.CKBUILDER_DEVNET === "1") {
          await deployment();
          ready = true;
        }
      } catch {}
      return json({
        ready,
        project:
          (
            await store.pool.query(
              "SELECT tx_hash,value,block_number FROM counter_projects WHERE user_id=$1",
              [user.id],
            )
          ).rows[0] || null,
        receipts: (
          await store.pool.query(
            "SELECT network,tx_hash,block_number,value FROM chain_receipts WHERE user_id=$1 ORDER BY created_at DESC LIMIT 10",
            [user.id],
          )
        ).rows,
      });
    }
    if (path === "integration" && post) {
      if (process.env.CKBUILDER_DEVNET !== "1")
        throw new HttpError(
          503,
          "Start and deploy the local devnet counter before continuing.",
        );
      const p = z
        .object({
          action: z.enum(["create", "increment"]),
          nextValue: z
            .string()
            .regex(/^\d{1,20}$/)
            .optional(),
        })
        .parse(body);
      await store.rate(user.id, "devnet", 15);
      return json(
        await store.tx(async (db) => {
          // One local fixture treasury: serialize its transactions across learners.
          await db.query(
            "SELECT pg_advisory_xact_lock(hashtext('devnet-treasury'))",
          );
          const prior = (
            await db.query(
              "SELECT tx_hash,value FROM counter_projects WHERE user_id=$1",
              [user.id],
            )
          ).rows[0];
          if (p.action === "create" && prior) return prior;
          if (p.action === "increment" && !prior)
            throw new HttpError(400, "Create the counter first.");
          if (prior && p.nextValue !== (BigInt(prior.value) + 1n).toString())
            throw new HttpError(
              400,
              "The proposed state must increment the live counter by one.",
            );
          const result = await counterTransaction(
            user.id,
            prior ? { hash: prior.tx_hash, value: prior.value } : undefined,
            p.nextValue,
          );
          await db.query(
            "INSERT INTO counter_projects(user_id,tx_hash,value,block_number) VALUES($1,$2,$3,$4) ON CONFLICT(user_id) DO UPDATE SET tx_hash=$2,value=$3,block_number=$4,updated_at=now()",
            [user.id, result.hash, result.value, result.block],
          );
          await db.query(
            "INSERT INTO chain_receipts(id,user_id,network,tx_hash,block_number,value) VALUES($1,$2,'devnet',$3,$4,$5)",
            [randomUUID(), user.id, result.hash, result.block, result.value],
          );
          return result;
        }),
      );
    }
    if (path === "squads" && !post) return json(await store.squads(user.id));
    if (path === "squads/discussion" && !post) {
      const squad = z.uuid().parse(url.searchParams.get("squadId"));
      return json(await discussionPosts(store.pool,user.id,squad));
    }
    if (path === "squads/discussion" && post) {
      const p = z.object({
        squadId:z.uuid(),exerciseId:idSchema,phase:z.enum(["claim","challenge","synthesis"]),
        parentId:z.uuid().nullable(),body:z.string().trim().min(30).max(1200),
      }).parse(body);
      await store.rate(user.id,"squad-discussion",30,1440);
      return json(await createDiscussionPost(store.pool,user.id,p.squadId,p.exerciseId,p.phase,p.parentId,p.body));
    }
    if (path === "squads/create" && post) {
      const p = z
        .object({
          name: z.string().trim().min(2).max(60),
          weeklyGoal: z.number().int().min(1).max(100).default(5),
        })
        .parse(body);
      await store.rate(user.id, "squad-create", 5, 1440);
      return json(await store.createSquad(user.id, p.name, p.weeklyGoal));
    }
    if (path === "squads/join" && post) {
      return json(
        await store.joinSquad(
          user.id,
          z.string().min(20).max(100).parse(body.invite),
        ),
      );
    }
    if (path.startsWith("squads/") && post) {
      const squad = z.uuid().parse(body.squadId);
      await store.member(user.id, squad);
      if (path === "squads/visibility") {
        await store.pool.query(
          "UPDATE memberships SET share_progress=$3 WHERE squad_id=$1 AND user_id=$2",
          [squad, user.id, z.boolean().parse(body.share)],
        );
        return json({ ok: true });
      }
      if (path === "squads/remove") {
        await store.removeMember(user.id, squad, z.uuid().parse(body.userId));
        return json({ ok: true });
      }
      if (path === "squads/reflect" || path === "squads/report") {
        const text = z.string().trim().min(3).max(2000).parse(body.body);
        if (path === "squads/reflect")
          await store.pool.query(
            "INSERT INTO reflections(id,squad_id,user_id,body) VALUES($1,$2,$3,$4)",
            [randomUUID(), squad, user.id, text],
          );
        else
          await store.pool.query(
            "INSERT INTO reports(id,squad_id,reporter_id,body) VALUES($1,$2,$3,$4)",
            [randomUUID(), squad, user.id, text],
          );
        return json({ ok: true });
      }
    }
    throw new HttpError(404, "Endpoint not found");
  } catch (e) {
    if (e instanceof ZodError)
      return json(
        { error: "Check your input.", details: e.issues.map((i) => i.message) },
        400,
      );
    if (e instanceof HttpError) return json({ error: e.message }, e.status);
    console.error(
      "API request failed",
      e instanceof Error ? e.message : "unknown",
    );
    return json(
      {
        error:
          "The service is temporarily unavailable. Your saved work is safe.",
      },
      503,
    );
  }
}
export const GET = handle;
export const POST = handle;
