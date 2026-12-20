/**
 * Evidence behind every exercise, keyed by title: the knowledge components
 * it serves (docs/evidence/knowledge-components.md), the real-world error
 * classes it targets (docs/evidence/misconceptions.md) and the chain fixtures
 * (scripts/chain-fixtures.ts) whose node verdicts back its claim. An exercise
 * with no entry here fails content checks: unevidenced content is removed,
 * not shipped.
 */
export const PINNED_CKB = "0.208.0";
export type Evidence = { kcs: string[]; classes: number[]; fixtures: string[] };
export const evidence: Record<string, Evidence> = {
  "What survives a transaction?": {
    kcs: ["KC-A1", "KC-A3"],
    classes: [6],
    fixtures: ["input-dead"],
  },
  "Price a cell": {
    kcs: ["KC-B1", "KC-B2"],
    classes: [2],
    fixtures: [
      "capacity-minimum-accept",
      "capacity-minimum-reject",
      "capacity-data-counts",
    ],
  },
  "Capacity versus balance": {
    kcs: ["KC-B2"],
    classes: [2],
    fixtures: ["capacity-minimum-accept", "capacity-minimum-reject"],
  },
  "Work in shannons": { kcs: ["KC-B1"], classes: [2, 3], fixtures: [] },
  "Explain the mental model": {
    kcs: ["KC-A1", "KC-A3"],
    classes: [6],
    fixtures: [],
  },
  "Who guards ownership?": {
    kcs: ["KC-C1", "KC-C2", "KC-C3"],
    classes: [10],
    fixtures: [],
  },
  "Bytes are not free": {
    kcs: ["KC-B2", "KC-H3"],
    classes: [2],
    fixtures: ["capacity-data-counts", "capacity-data-counts-accept"],
  },
  "Cell foundations checkpoint": {
    kcs: ["KC-B1", "KC-B2"],
    classes: [2],
    fixtures: ["capacity-minimum-accept", "capacity-data-counts-accept"],
  },
  "Where does the fee go?": {
    kcs: ["KC-B3"],
    classes: [3],
    fixtures: ["fee-zero-rejected"],
  },
  "Balance the transaction": {
    kcs: ["KC-B3"],
    classes: [3],
    fixtures: ["outputs-exceed-inputs"],
  },
  "Double consumption": {
    kcs: ["KC-A2"],
    classes: [6],
    fixtures: ["input-dead", "input-duplicate"],
  },
  "Inspect before signing": {
    kcs: ["KC-D1", "KC-E2"],
    classes: [6, 7],
    fixtures: [],
  },
  "Fee-rate rounding": {
    kcs: ["KC-B4", "KC-H3"],
    classes: [3],
    fixtures: ["fee-exact-minimum", "fee-one-shannon-short"],
  },
  "Outputs and output data": {
    kcs: ["KC-A3", "KC-D1"],
    classes: [1],
    fixtures: [],
  },
  "A tiny change problem": {
    kcs: ["KC-B2", "KC-B3"],
    classes: [2, 3],
    fixtures: ["capacity-minimum-reject"],
  },
  "Read a fee rejection": {
    kcs: ["KC-B4"],
    classes: [3],
    fixtures: ["fee-zero-rejected", "fee-one-shannon-short"],
  },
  "Who rounded my cell?": {
    kcs: ["KC-B2", "KC-D2"],
    classes: [2],
    fixtures: ["capacity-minimum-reject", "capacity-data-counts"],
  },
  "Decode a since": {
    kcs: ["KC-G1"],
    classes: [11],
    fixtures: ["since-relative-immature", "since-absolute-past"],
  },
  "Transaction checkpoint": {
    kcs: ["KC-B3"],
    classes: [3],
    fixtures: ["outputs-exceed-inputs", "fee-zero-rejected"],
  },
  "Lock or type?": { kcs: ["KC-C2", "KC-C3"], classes: [10], fixtures: [] },
  "Witnesses are evidence": {
    kcs: ["KC-E1", "KC-E2"],
    classes: [7],
    fixtures: ["witness-empty"],
  },
  "What does code_hash identify?": {
    kcs: ["KC-C1", "KC-F2"],
    classes: [8, 9],
    fixtures: ["hash-type-data-for-type-script"],
  },
  "Script success": {
    kcs: ["KC-C5"],
    classes: [4],
    fixtures: ["witness-wrong-key"],
  },
  "Find required code deps": {
    kcs: ["KC-F1"],
    classes: [5],
    fixtures: ["cell-dep-missing", "cell-dep-unknown-outpoint"],
  },
  "Validation is not mutation": {
    kcs: ["KC-C3", "KC-A3"],
    classes: [6],
    fixtures: [],
  },
  "Unknown or Dead?": {
    kcs: ["KC-A2", "KC-F1", "KC-D2"],
    classes: [5, 6],
    fixtures: ["cell-dep-unknown-outpoint", "input-dead"],
  },
  "Which error code?": {
    kcs: ["KC-E3", "KC-C5"],
    classes: [7],
    fixtures: ["witness-wrong-key", "witness-empty"],
  },
  "ScriptNotFound with the right code hash": {
    kcs: ["KC-F2", "KC-F3"],
    classes: [9],
    fixtures: ["hash-type-data-for-type-script"],
  },
  "Which error comes first?": {
    kcs: ["KC-D2"],
    classes: [5, 7],
    fixtures: ["cell-dep-unknown-outpoint"],
  },
  "Script reasoning checkpoint": {
    kcs: ["KC-C3", "KC-C5"],
    classes: [4, 6],
    fixtures: [],
  },
  "Parse a CKB quantity": { kcs: ["KC-B1"], classes: [2], fixtures: [] },
  "Chain reads can be stale": {
    kcs: ["KC-A2", "KC-A5"],
    classes: [6, 16],
    fixtures: ["input-dead"],
  },
  "Construct a Script": { kcs: ["KC-C1"], classes: [8], fixtures: [] },
  "A safety rail, not a rule": {
    kcs: ["KC-B4", "KC-C1"],
    classes: [18],
    fixtures: [
      "outputs-validator-rejects-custom-lock",
      "outputs-validator-passthrough-accepts-custom-lock",
    ],
  },
  "A trustworthy signing preview": {
    kcs: ["KC-E2", "KC-D1"],
    classes: [7],
    fixtures: [],
  },
  "CCC checkpoint": { kcs: ["KC-D1"], classes: [1], fixtures: [] },
  "What runs on CKB?": { kcs: ["KC-I1"], classes: [4], fixtures: [] },
  "Why checked arithmetic?": {
    kcs: ["KC-C5", "KC-I1"],
    classes: [4],
    fixtures: [],
  },
  "Rust: decode a counter": {
    kcs: ["KC-H1", "KC-H2"],
    classes: [1],
    fixtures: [],
  },
  "Rust: script exit decision": { kcs: ["KC-C5"], classes: [4], fixtures: [] },
  "Host test versus VM proof": {
    kcs: ["KC-I1", "KC-I4"],
    classes: [4],
    fixtures: [],
  },
  "Choose a data source": {
    kcs: ["KC-I3", "KC-C4"],
    classes: [4],
    fixtures: [],
  },
  "A real counter validator": {
    kcs: ["KC-C3", "KC-C4", "KC-I2", "KC-I3"],
    classes: [4],
    fixtures: [],
  },
  "Drain the counter": {
    kcs: ["KC-C3", "KC-C4"],
    classes: [4, 10],
    fixtures: [],
  },
  "Rust script checkpoint": {
    kcs: ["KC-C3", "KC-C4", "KC-I2"],
    classes: [4],
    fixtures: [],
  },
  "Who computes the next state?": {
    kcs: ["KC-A3", "KC-C3"],
    classes: [6],
    fixtures: [],
  },
  "Encode state": { kcs: ["KC-H1"], classes: [1], fixtures: [] },
  "Counter cell capacity": {
    kcs: ["KC-B2", "KC-H3"],
    classes: [2],
    fixtures: ["capacity-data-counts-accept"],
  },
  "Trace one increment": {
    kcs: ["KC-A3", "KC-A5"],
    classes: [6],
    fixtures: [],
  },
  "Pending is not confirmed": { kcs: ["KC-A5"], classes: [6], fixtures: [] },
  "Review your design": {
    kcs: ["KC-A5", "KC-I4"],
    classes: [4, 6],
    fixtures: [],
  },
  "Safe retry": {
    kcs: ["KC-A2", "KC-A5"],
    classes: [6],
    fixtures: ["input-dead"],
  },
  "Counter application checkpoint": {
    kcs: ["KC-B2", "KC-B3"],
    classes: [2, 3],
    fixtures: ["capacity-data-counts-accept"],
  },
};
export function evidenceFor(title: string): Evidence {
  const e = evidence[title];
  if (!e) throw new Error(`No evidence authored for exercise "${title}"`);
  return {
    kcs: [...e.kcs],
    classes: [...e.classes],
    fixtures: [...e.fixtures],
  };
}
