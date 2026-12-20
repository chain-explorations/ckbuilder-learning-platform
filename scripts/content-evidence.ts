/**
 * Content evidence check. Fails when any exercise lacks a knowledge component,
 * when an exercise cites a chain fixture that does not exist, when a fixture
 * is cited by no exercise, or when the recorded chain evidence (from
 * verify:chain) is missing, stale against the pinned node, or has failures.
 * Prints the per-exercise evidence table that the curriculum rewrite is
 * judged by.
 */
import { readFile } from "node:fs/promises";
import { exercises } from "../src/lib/curriculum";
import { PINNED_CKB } from "../src/lib/evidence";
import { fixtures } from "./chain-fixtures";
const ids = new Set(fixtures.map((f) => f.id));
const problems: string[] = [];
const cited = new Set<string>();
for (const e of exercises) {
  if (!e.kcs.length)
    problems.push(`${e.id} "${e.title}" has no knowledge component`);
  for (const f of e.fixtures) {
    if (!ids.has(f)) problems.push(`${e.id} cites unknown fixture ${f}`);
    cited.add(f);
  }
}
for (const f of fixtures)
  if (!cited.has(f.id))
    problems.push(`fixture ${f.id} is cited by no exercise`);
let chain:
  | {
      node: string;
      verifiedAt: string;
      fixtures: {
        id: string;
        ok: boolean;
        nodeError?: string;
        txHash?: string;
      }[];
    }
  | undefined;
try {
  chain = JSON.parse(
    await readFile("artifacts/verification/chain-evidence.json", "utf8"),
  );
} catch {
  problems.push(
    "no chain evidence: run `npm run devnet` and `npm run verify:chain` first",
  );
}
if (chain) {
  if (!chain.node.startsWith(PINNED_CKB))
    problems.push(
      `chain evidence is from ckb ${chain.node}, content is pinned to ${PINNED_CKB}`,
    );
  const verified = new Set(chain.fixtures.filter((f) => f.ok).map((f) => f.id));
  for (const f of fixtures)
    if (!verified.has(f.id))
      problems.push(
        `fixture ${f.id} is not verified in the recorded chain evidence`,
      );
}
const byModule = new Map<string, typeof exercises>();
for (const e of exercises)
  byModule.set(e.moduleId, [...(byModule.get(e.moduleId) ?? []), e]);
console.log(
  `| id | title | kind | knowledge components | error classes | chain fixtures |\n| --- | --- | --- | --- | --- | --- |`,
);
for (const e of exercises)
  console.log(
    `| ${e.id} | ${e.title} | ${e.kind} | ${e.kcs.join(", ")} | ${e.classes.join(", ")} | ${e.fixtures.join(", ") || "none"} |`,
  );
const withFixtures = exercises.filter((e) => e.fixtures.length).length;
console.log(
  `\n${exercises.length} exercises; ${withFixtures} backed by node-verified fixtures; ${ids.size} fixtures${chain ? ` verified against ckb ${chain.node} at ${chain.verifiedAt}` : ""}.`,
);
if (problems.length) {
  console.error("\nContent evidence problems:\n- " + problems.join("\n- "));
  process.exit(1);
}
