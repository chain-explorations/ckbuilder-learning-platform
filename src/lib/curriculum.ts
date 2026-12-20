import type {
  Exercise,
  LearningModule,
  PublicExercise,
  Language,
} from "./types";
import { evidenceFor } from "./evidence";
const sources = [
  {
    title: "How CKB works",
    url: "https://docs.nervos.org/docs/getting-started/how-ckb-works",
  },
  {
    title: "CCC concepts and guides",
    url: "https://docs.ckbccc.com/en/docs/getting-started/introduction",
  },
];
const ts = (body: string) =>
  `export function solve(input: any): any {\n  ${body}\n}`;
const rust = (body: string) =>
  `use serde_json::{Value, json};\npub fn solve(input: Value) -> Value {\n    ${body}\n}`;
const conceptLessons: Record<string, string> = {
  cells:
    "CKB state is carried by cells. Trace which cells are live before and after a transaction, then identify the new state without assuming an input can be edited.",
  capacity:
    "Capacity serves as both value and storage budget. Count the bytes occupied by each output before deciding whether its capacity is sufficient.",
  shannons:
    "One CKB contains 100,000,000 shannons. Keep amounts as integer strings or bigint so conversion never loses precision.",
  locks:
    "Every cell has spending conditions. When reasoning about ownership, distinguish permission to consume a cell from rules governing its data.",
  fees: "A transaction must account for the difference between total input and output capacity. Keep fees separate from the minimum capacity required by each output.",
  transactions:
    "Follow a transaction in order: choose live inputs, describe new outputs and their data, then check capacity conservation and validation.",
  scripts:
    "A script validates a proposed transaction. Read its code identity, arguments and execution result before deciding which rule accepted or rejected a transition.",
  witnesses:
    "Witnesses carry transaction-specific evidence. Consider which validation step needs that evidence and which historical cell remains immutable.",
  dependencies:
    "A script cannot be executed unless its code is available through the transaction's dependencies. Compare required and supplied code before debugging the script itself.",
  counter:
    "A counter update proposes a replacement cell. The builder creates the next value; validation checks whether the transition obeys the rule.",
  wallets:
    "A wallet can expose an address or sign a challenge. Only a verified proof of control should establish an account session.",
  ccc: "CCC provides typed helpers for CKB quantities, cells and transactions. Check each helper's input units and return type before composing calls.",
  indexer:
    "An indexer helps find candidate live cells. Recheck current chain state before spending because indexed results can become stale.",
  serialization:
    "CKB structures are byte-encoded. Inspect field order, width and endianness before interpreting raw data.",
  rust: "CKB scripts compile for the CKB-VM target. Keep parsing and arithmetic explicit, and return a nonzero error when validation should fail.",
  confirmation:
    "Broadcasting starts a transaction's lifecycle. Query its status before treating the proposed state change as committed.",
};
function q(
  title: string,
  concept: string,
  prompt: string,
  options: string[],
  answer: string,
  lesson: string,
): Partial<Exercise> {
  return {
    title,
    kind: "quiz",
    concepts: [concept],
    prompt,
    options,
    answer,
    lesson: conceptLessons[concept],
    hints: [
      lesson,
      "Compare each option with the transaction or script state described in the prompt.",
    ],
    solution: answer,
  };
}
function c(
  title: string,
  concept: string,
  prompt: string,
  solution: string,
  tests: Exercise["tests"],
  language: Language = "typescript",
): Partial<Exercise> {
  return {
    title,
    kind: "code",
    concepts: [concept],
    prompt,
    solution,
    tests,
    language,
    starter:
      language === "rust"
        ? rust('todo!("Implement this function")')
        : ts('throw new Error("Your implementation goes here");'),
    lesson: conceptLessons[concept],
  };
}
function e(
  title: string,
  concept: string,
  prompt: string,
  solution: string,
): Partial<Exercise> {
  return {
    title,
    kind: "explain",
    concepts: [concept],
    prompt,
    lesson: conceptLessons[concept],
    solution,
  };
}
const counterScript = `#![no_std]\n#![no_main]\nuse ckb_std::{default_alloc, entry, ckb_constants::Source, high_level::load_cell_data};\nentry!(main);\ndefault_alloc!();\nfn main() -> i8 {\n    let old = match load_cell_data(0, Source::GroupInput) { Ok(v) => v, Err(_) => return 5 };\n    let new = match load_cell_data(0, Source::GroupOutput) { Ok(v) => v, Err(_) => return 5 };\n    if old.len()!=8 || new.len()!=8 { return 6; }\n    let a=u64::from_le_bytes(old.try_into().unwrap());\n    let b=u64::from_le_bytes(new.try_into().unwrap());\n    if a.checked_add(1)==Some(b) {0} else {7}\n}`;
const moduleData: {
  title: string;
  description: string;
  items: Partial<Exercise>[];
  checkpoint: Partial<Exercise>;
}[] = [
  {
    title: "Think in cells",
    description: "Understand state, ownership and the cost of storing bytes.",
    items: [
      q(
        "What survives a transaction?",
        "cells",
        "A transaction consumes a cell containing a counter. What happens to that input cell?",
        [
          "It is edited in place",
          "It becomes dead; outputs hold the new state",
          "It returns to the mempool",
        ],
        "It becomes dead; outputs hold the new state",
        "CKB state changes consume live inputs and create new outputs. A spent cell remains part of history.",
      ),
      c(
        "Price a cell",
        "capacity",
        "Return the minimum capacity in CKB for {dataBytes, lockArgsBytes, typeArgsBytes}. typeArgsBytes is null when there is no type script. Count 8 capacity bytes and 33 bytes plus args for each script.",
        ts(
          "return 8+33+input.lockArgsBytes+(input.typeArgsBytes===null?0:33+input.typeArgsBytes)+input.dataBytes;",
        ),
        [
          {
            input: { dataBytes: 0, lockArgsBytes: 20, typeArgsBytes: null },
            expected: 61,
          },
          {
            input: { dataBytes: 16, lockArgsBytes: 20, typeArgsBytes: 20 },
            expected: 130,
          },
        ],
      ),
      q(
        "Capacity versus balance",
        "capacity",
        "A 61 CKB minimum applies to which cell?",
        [
          "Every possible cell",
          "An empty cell with a 20-byte-args lock and no type script",
          "Only token cells",
        ],
        "An empty cell with a 20-byte-args lock and no type script",
        "Minimum occupied capacity depends on the exact script and data sizes.",
      ),
      c(
        "Work in shannons",
        "shannons",
        "Convert an integer CKB amount given as a string to a shannon string. Use bigint to preserve precision.",
        ts("return (BigInt(input)*100000000n).toString();"),
        [
          { input: "61", expected: "6100000000" },
          { input: "9007199254740993", expected: "900719925474099300000000" },
        ],
      ),
      e(
        "Explain the mental model",
        "cells",
        "Explain why changing a CKB counter creates an output instead of editing its input. Compare this with an account-based chain.",
        "A transaction consumes the old live cell and creates a replacement with new data; scripts validate that transition.",
      ),
      q(
        "Who guards ownership?",
        "locks",
        "Which script is required on every cell?",
        ["Lock script", "Type script", "Both are optional"],
        "Lock script",
        "The lock script controls spending. A type script is optional and can constrain state transitions.",
      ),
      e(
        "Bytes are not free",
        "capacity",
        "Explain why adding 32 data bytes can make a previously valid cell underfunded.",
        "Stored bytes increase occupied capacity. Adding 32 bytes requires another 32 CKB of capacity, independently of transaction fees.",
      ),
    ],
    checkpoint: c(
      "Cell foundations checkpoint",
      "capacity",
      "For each cell {dataBytes, lockArgsBytes}, return its required shannons as a string. No type script is present.",
      ts(
        "return input.map((c:any)=>(BigInt(41+c.lockArgsBytes+c.dataBytes)*100000000n).toString());",
      ),
      [
        {
          input: [
            { dataBytes: 0, lockArgsBytes: 20 },
            { dataBytes: 32, lockArgsBytes: 20 },
          ],
          expected: ["6100000000", "9300000000"],
        },
        {
          input: [{ dataBytes: 1, lockArgsBytes: 0 }],
          expected: ["4200000000"],
        },
      ],
    ),
  },
  {
    title: "Build a transaction",
    description: "Select inputs, conserve capacity and make valid change.",
    items: [
      q(
        "Where does the fee go?",
        "fees",
        "Input capacity totals 200 CKB; outputs total 199.999 CKB. What is the fee?",
        ["0.001 CKB", "199.999 CKB", "No fee"],
        "0.001 CKB",
        "The capacity difference between inputs and outputs pays the transaction fee.",
      ),
      c(
        "Balance the transaction",
        "capacity",
        "Return change in shannons as a string from {inputs: string[], payment: string, fee: string}. Return null if insufficient.",
        ts(
          "const n=input.inputs.reduce((a:bigint,b:string)=>a+BigInt(b),0n)-BigInt(input.payment)-BigInt(input.fee); return n<0n?null:n.toString();",
        ),
        [
          {
            input: { inputs: ["100", "50"], payment: "120", fee: "3" },
            expected: "27",
          },
          {
            input: { inputs: ["10"], payment: "10", fee: "1" },
            expected: null,
          },
        ],
      ),
      q(
        "Double consumption",
        "transactions",
        "Can two accepted transactions consume the same live input?",
        ["Yes if fees differ", "No", "Yes if outputs differ"],
        "No",
        "A cell can be consumed once. Building against stale live-cell data can fail.",
      ),
      e(
        "Inspect before signing",
        "transactions",
        "Name the transaction details you would check before signing a transfer.",
        "Check the network, input ownership, destination locks, amounts, change, fees, dependencies and any type-script effects.",
      ),
      c(
        "Fee-rate rounding",
        "fees",
        "Calculate the minimum fee the node accepts: ceil((sizeBytes + 4) * rateShannonsPerKB / 1000). The 4 bytes are the transaction's offset slot in the block's transaction vector, which the node counts as in-block size. Return an integer.",
        ts(
          "return Math.ceil((input.sizeBytes+4)*input.rateShannonsPerKB/1000);",
        ),
        [
          { input: { sizeBytes: 460, rateShannonsPerKB: 1000 }, expected: 464 },
          {
            input: { sizeBytes: 996, rateShannonsPerKB: 1000 },
            expected: 1000,
          },
          {
            input: { sizeBytes: 997, rateShannonsPerKB: 1000 },
            expected: 1001,
          },
          { input: { sizeBytes: 460, rateShannonsPerKB: 1500 }, expected: 696 },
        ],
      ),
      q(
        "Outputs and output data",
        "transactions",
        "How are outputs and outputs_data associated?",
        ["By matching position", "By sorting hashes", "They are unrelated"],
        "By matching position",
        "Every output has corresponding data at the same index.",
      ),
      e(
        "A tiny change problem",
        "capacity",
        "A transaction leaves 20 CKB change for a standard empty 61 CKB cell. Explain two ways to fix it.",
        "Select more input capacity or deliberately revise the outputs/fee with explicit user consent. Do not silently create an invalid change cell.",
      ),
      q(
        "Read a fee rejection",
        "fees",
        "A pinned CKB 0.208.0 node answered send_transaction with: PoolRejectedTransactionByMinFeeRate: The min fee rate is 1000 shannons/KW, requiring a transaction fee of at least 464 shannons, but the fee provided is only 460. What fixes it?",
        [
          "Lower the last output by at least 4 shannons: the rate applies to the transaction's in-block size, so the fee is a function of bytes",
          "Resubmit unchanged: a fresh chain has no fee history, so the node cannot enforce a rate",
          "Add the fixed 100,000-shannon fee that wallets use",
        ],
        "Lower the last output by at least 4 shannons: the rate applies to the transaction's in-block size, so the fee is a function of bytes",
        "The node computes the minimum from the serialized size plus 4 bytes at 1000 shannons per 1000 bytes. The error is a tx-pool policy rejection: raise the fee and resubmit.",
      ),
      q(
        "Who rounded my cell?",
        "capacity",
        "You set an output to 6,099,999,999 shannons under a 20-byte-args lock. CCC's Transaction.from sends 6,100,000,000. Submitting your authored value by raw RPC returns InsufficientCellCapacity. Which statement is true?",
        [
          "The node enforces occupied <= capacity; the SDK only hid the rule by rounding up to the occupied size",
          "The SDK enforces the minimum; the node would accept any capacity",
          "The missing shannon was taken as the fee",
        ],
        "The node enforces occupied <= capacity; the SDK only hid the rule by rounding up to the occupied size",
        "CellOutput.from raises any authored capacity to its occupied size whenever output data is attached. The node, not the wallet, is the authority: one shannon short is rejected before any script runs.",
      ),
      c(
        "Decode a since",
        "transactions",
        "Given a since value as a decimal string, return {relative, metric, value}. Bit 63 set means relative. Bits 61 and 62 select the metric: 0 block, 1 epoch, 2 timestamp. The low 56 bits are the value, returned as a decimal string.",
        ts(
          'const s=BigInt(input); const metric=["block","epoch","timestamp"][Number((s>>61n)&3n)]; return {relative:(s>>63n)===1n, metric, value:(s&((1n<<56n)-1n)).toString()};',
        ),
        [
          {
            input: "9223372036854776808",
            expected: { relative: true, metric: "block", value: "1000" },
          },
          {
            input: "1",
            expected: { relative: false, metric: "block", value: "1" },
          },
          {
            input: "2305843009213693953",
            expected: { relative: false, metric: "epoch", value: "1" },
          },
          {
            input: "13835058055282164712",
            expected: { relative: true, metric: "timestamp", value: "1000" },
          },
        ],
      ),
    ],
    checkpoint: c(
      "Transaction checkpoint",
      "transactions",
      "Given {inputs,outputs} arrays of capacity strings, return fee as a string, or null when outputs exceed inputs.",
      ts(
        "const sum=(a:string[])=>a.reduce((n,v)=>n+BigInt(v),0n); const fee=sum(input.inputs)-sum(input.outputs); return fee>=0n?fee.toString():null;",
      ),
      [
        {
          input: {
            inputs: ["20000000000"],
            outputs: ["10000000000", "9999900000"],
          },
          expected: "100000",
        },
        { input: { inputs: ["10"], outputs: ["11"] }, expected: null },
      ],
    ),
  },
  {
    title: "Understand validation",
    description: "Follow locks, types, witnesses and script dependencies.",
    items: [
      q(
        "Lock or type?",
        "scripts",
        "Which script should enforce a token supply invariant?",
        ["A type script", "Only the sender lock", "The indexer"],
        "A type script",
        "Locks authorize consumption; types express rules about assets or state.",
      ),
      q(
        "Witnesses are evidence",
        "witnesses",
        "A transaction needs a signature for its input lock. Where does the signature belong?",
        [
          "In transaction witnesses",
          "By rewriting the input cell",
          "In the output capacity field",
        ],
        "In transaction witnesses",
        "An input references immutable historical state. Witnesses supply transaction-specific authorization data for validation.",
      ),
      q(
        "What does code_hash identify?",
        "scripts",
        "What identifies the executable code or its locating type script?",
        ["code_hash with hash_type", "args alone", "Cell capacity"],
        "code_hash with hash_type",
        "Interpret code_hash together with hash_type. args parameterize an instance of a script.",
      ),
      q(
        "Script success",
        "scripts",
        "Which exit code indicates successful CKB script execution?",
        ["0", "1", "Any positive number"],
        "0",
        "Non-zero exit codes signal script failure. Preserve the code when diagnosing a transaction.",
      ),
      c(
        "Find required code deps",
        "dependencies",
        "Given {required:string[],provided:string[]}, return missing dependency IDs without duplicates.",
        ts(
          "return [...new Set(input.required.filter((id:string)=>!input.provided.includes(id)))];",
        ),
        [
          {
            input: { required: ["a", "b", "b"], provided: ["a"] },
            expected: ["b"],
          },
          { input: { required: [], provided: [] }, expected: [] },
        ],
      ),
      e(
        "Validation is not mutation",
        "scripts",
        "Explain what a counter type script checks and who creates the next counter value.",
        "The transaction builder creates the output. The type script reads the transition and accepts or rejects it.",
      ),
      q(
        "Unknown or Dead?",
        "dependencies",
        "The node answered: TransactionFailedToResolve: Resolve failed Unknown(OutPoint(0xabab...00000000)). The signature is correct and the fee is fine. What happened?",
        [
          "This node has never seen that outpoint: the cell dep is stale, mistyped, or copied from another network",
          "Another transaction consumed the cell first; the node would have said Dead",
          "The lock script rejected the signature",
        ],
        "This node has never seen that outpoint: the cell dep is stale, mistyped, or copied from another network",
        "Resolution runs before any script. Unknown means the outpoint is not in this node's cell set; Dead means it existed and was consumed. Neither is a signature problem.",
      ),
      q(
        "Which error code?",
        "witnesses",
        "A transaction fails with TransactionScriptError { source: Inputs[0].Lock, cause: ValidationFailure: see error code -31 }. The transaction, cell deps and fee are all correct. What does -31 mean for the secp256k1-blake160 lock?",
        [
          "The public key recovered from the signature does not hash to the lock args: a different key signed, or the wrong message was signed",
          "The witness is missing entirely",
          "The transaction exceeded its cycle limit",
        ],
        "The public key recovered from the signature does not hash to the lock args: a different key signed, or the wrong message was signed",
        "Script error codes belong to the script, not the node. For the system lock, -31 is the pubkey hash mismatch; an empty witness fails earlier with -3 because the witness cannot even be loaded.",
      ),
      q(
        "ScriptNotFound with the right code hash",
        "dependencies",
        "A cell is locked with the secp256k1-blake160 code hash but hash_type data. Spending it fails: ScriptNotFound: code_hash: Byte32(0x9bd7...cce8). The dep group is present. Why?",
        [
          "hash_type data looks for a dep cell whose data hash equals code_hash; the system lock is addressed by its type hash, so no cell matches",
          "The dep group only works for hash_type type",
          "The code hash is for testnet, not this chain",
        ],
        "hash_type data looks for a dep cell whose data hash equals code_hash; the system lock is addressed by its type hash, so no cell matches",
        "code_hash alone identifies nothing. hash_type says whether it is a data hash or a type-script hash, and it also pins the VM version. The same 32 bytes with the wrong hash_type is a different, unresolvable script.",
      ),
      q(
        "Which error comes first?",
        "scripts",
        "A transaction references a cell dep that does not exist and also carries a signature from the wrong key. Which error does the node report?",
        [
          "The resolution error: inputs and deps are resolved before any script runs",
          "The signature error: lock scripts run first",
          "Both, as a list",
        ],
        "The resolution error: inputs and deps are resolved before any script runs",
        "Verification is staged in a fixed order: structure, resolution, maturity and since, capacity, then scripts, then fee policy. Reading which stage an error names tells you how far the transaction got.",
      ),
    ],
    checkpoint: c(
      "Script reasoning checkpoint",
      "scripts",
      "Given transitions {before,after,exitCode}, return true only when every transition increments once and has exit code zero.",
      ts(
        "return input.every((x:any)=>x.exitCode===0&&BigInt(x.after)===BigInt(x.before)+1n);",
      ),
      [
        { input: [{ before: "1", after: "2", exitCode: 0 }], expected: true },
        { input: [{ before: "1", after: "2", exitCode: 7 }], expected: false },
      ],
    ),
  },
  {
    title: "Build with CCC",
    description: "Inspect chain data and construct real SDK objects.",
    items: [
      c(
        "Parse a CKB quantity",
        "ccc",
        "Import { ccc } from @ckb-ccc/core. Use ccc.fixedPointFrom to convert a decimal CKB string into shannons. Return a decimal string.",
        `import { ccc } from '@ckb-ccc/core';\nexport function solve(input: string){ return ccc.fixedPointFrom(input).toString(); }`,
        [
          { input: "61.5", expected: "6150000000" },
          { input: "0.00000001", expected: "1" },
        ],
      ),
      q(
        "Chain reads can be stale",
        "indexer",
        "An indexer returned a live cell, but another transaction spent it before your broadcast. What should your app do?",
        [
          "Refresh live cells and rebuild",
          "Replay the stale input unchanged",
          "Assume the indexer can restore it",
        ],
        "Refresh live cells and rebuild",
        "Another transaction can consume it. Re-query and rebuild rather than repeatedly signing stale inputs.",
      ),
      c(
        "Construct a Script",
        "ccc",
        "Import CCC and create a Script from {codeHash,hashType,args}. Return its args and hashType as an object.",
        `import { ccc } from '@ckb-ccc/core';\nexport function solve(input: any){const s=ccc.Script.from(input);return {args:s.args,hashType:s.hashType};}`,
        [
          {
            input: {
              codeHash: "0x" + "11".repeat(32),
              hashType: "type",
              args: "0xab",
            },
            expected: { args: "0xab", hashType: "type" },
          },
        ],
      ),
      q(
        "A safety rail, not a rule",
        "ccc",
        "send_transaction with outputs_validator well_known_scripts_only returns -1102 PoolRejectedTransactionByOutputsValidator for a transaction that creates a cell under your own custom lock. The same transaction is accepted with passthrough. What does this tell you?",
        [
          "outputs_validator is node-side policy that refuses unfamiliar locks by default; the transaction itself is valid",
          "Custom locks are invalid on CKB until the node operator allows them",
          "The transaction is malformed and passthrough skipped verification",
        ],
        "outputs_validator is node-side policy that refuses unfamiliar locks by default; the transaction itself is valid",
        "Passthrough still runs full verification. The validator only protects users from sending CKB to a lock no wallet can open; a builder deploying a new lock passes passthrough deliberately.",
      ),
      e(
        "A trustworthy signing preview",
        "witnesses",
        "Explain why displaying a destination address is not enough for a trustworthy signing preview.",
        "The entire transaction matters: outputs, amounts, change, fees, network and script effects must match the intended action.",
      ),
    ],
    checkpoint: c(
      "CCC checkpoint",
      "ccc",
      "Use CCC to construct an empty Transaction with Transaction.from({}). Return {inputs,outputs,witnesses} containing each array length.",
      `import { ccc } from '@ckb-ccc/core';\nexport function solve(){const tx=ccc.Transaction.from({}); return {inputs:tx.inputs.length,outputs:tx.outputs.length,witnesses:tx.witnesses.length};}`,
      [{ input: null, expected: { inputs: 0, outputs: 0, witnesses: 0 } }],
    ),
  },
  {
    title: "Write your first script",
    description: "Practice Rust, then validate a real CKB binary.",
    items: [
      q(
        "What runs on CKB?",
        "rust",
        "What does a native Rust CKB script compile to?",
        ["A RISC-V executable", "JavaScript source", "An Ethereum ABI"],
        "A RISC-V executable",
        "CKB-VM executes RISC-V programs. Host Rust practice is not on-chain script validation.",
      ),
      e(
        "Why checked arithmetic?",
        "rust",
        "Explain why unchecked counter overflow would violate a state-transition rule.",
        "A wraparound can turn the maximum value into zero. checked_add makes overflow an explicit rejection.",
      ),
      c(
        "Rust: decode a counter",
        "serialization",
        "Read exactly eight JSON bytes and return the u64 little-endian value as a string. Return null if the length is wrong.",
        rust(
          "let a=input.as_array().unwrap(); if a.len()!=8{return Value::Null} let mut b=[0u8;8]; for(i,v)in a.iter().enumerate(){b[i]=v.as_u64().unwrap() as u8;} json!(u64::from_le_bytes(b).to_string())",
        ),
        [
          { input: [7, 0, 0, 0, 0, 0, 0, 0], expected: "7" },
          { input: [7], expected: null },
        ],
        "rust",
      ),
      c(
        "Rust: script exit decision",
        "rust",
        "Return JSON integer 0 when {before,after} increments by one, otherwise return 7.",
        rust(
          'let a=input["before"].as_u64().unwrap(); let b=input["after"].as_u64().unwrap(); json!(if a.checked_add(1)==Some(b){0}else{7})',
        ),
        [
          { input: { before: 1, after: 2 }, expected: 0 },
          { input: { before: 1, after: 3 }, expected: 7 },
        ],
        "rust",
      ),
      e(
        "Host test versus VM proof",
        "scripts",
        "Explain why passing a native Rust function test is not proof that a CKB script validates a transaction.",
        "A host test does not exercise the RISC-V binary, CKB syscalls, script groups or transaction context. CKB-VM validation does.",
      ),
      q(
        "Choose a data source",
        "scripts",
        "Which source selects inputs sharing the current type script?",
        ["GroupInput", "All outputs regardless of script", "Witness bytes"],
        "GroupInput",
        "GroupInput and GroupOutput refer to cells in the currently executing script group.",
      ),
      {
        title: "A real counter validator",
        kind: "code",
        language: "ckb",
        concepts: ["counter", "scripts"],
        prompt:
          "Implement a CKB type script accepting exactly an 8-byte u64 counter increment. Load GroupInput and GroupOutput cell zero, reject malformed data and overflow. The grader compiles your RISC-V binary and executes valid and invalid transactions in CKB-VM.",
        lesson:
          "Return zero only for the allowed transition. Use ckb_std syscalls through load_cell_data and Source.",
        starter: counterScript.replace(
          "if a.checked_add(1)==Some(b) {0} else {7}",
          "// Replace this permissive result with the transition check.\n    0",
        ),
        solution: counterScript,
        tests: [
          { input: { before: 41, after: 42 }, expected: true },
          { input: { before: 41, after: 43 }, expected: false },
          {
            input: { before: "18446744073709551615", after: 0 },
            expected: false,
          },
        ],
      },
      q(
        "Drain the counter",
        "scripts",
        "A counter type script checks only that GroupOutput[0] data equals GroupInput[0] data plus one. Which transaction does it wrongly accept?",
        [
          "One that spends one counter cell and creates two cells with the same type script: the second output is never checked",
          "One that increments by two",
          "One with no counter input at all",
        ],
        "One that spends one counter cell and creates two cells with the same type script: the second output is never checked",
        "A type script runs once per script group with virtual indices over every cell that carries it. A validator that reads only index 0 leaves every other cell in the group unconstrained; the reviewed counter rejects the group when index 1 exists.",
      ),
    ],
    checkpoint: {
      title: "Rust script checkpoint",
      kind: "checkpoint",
      language: "ckb",
      concepts: ["counter", "scripts"],
      prompt:
        "Write the complete counter type script again. Validate an exact checked u64 increment and reject malformed data.",
      lesson: "Combine Rust arithmetic, script groups and byte decoding.",
      starter: counterScript.replace(
        "if a.checked_add(1)==Some(b) {0} else {7}",
        "1",
      ),
      solution: counterScript,
      tests: [
        { input: { before: 0, after: 1 }, expected: true },
        { input: { before: 7, after: 7 }, expected: false },
        { input: { before: 7, after: 8, malformed: true }, expected: false },
      ],
    },
  },
  {
    title: "Ship a counter",
    description: "Connect state encoding, transactions and validation.",
    items: [
      q(
        "Who computes the next state?",
        "counter",
        "Who constructs the output holding the next counter?",
        [
          "The application transaction builder",
          "The type script mutates storage",
          "The explorer",
        ],
        "The application transaction builder",
        "The application proposes a transition; scripts validate it.",
      ),
      c(
        "Encode state",
        "serialization",
        "Encode a u64 decimal string into an eight-byte little-endian array.",
        ts(
          "let n=BigInt(input);const b=[];for(let i=0;i<8;i++){b.push(Number(n&255n));n>>=8n;}return b;",
        ),
        [
          { input: "256", expected: [0, 1, 0, 0, 0, 0, 0, 0] },
          { input: "42", expected: [42, 0, 0, 0, 0, 0, 0, 0] },
        ],
      ),
      c(
        "Counter cell capacity",
        "capacity",
        "Return occupied CKB for a counter cell with eight data bytes, a lock with 20-byte args, and a type script with input.typeArgsBytes.",
        ts("return 8+53+33+input.typeArgsBytes+8;"),
        [
          { input: { typeArgsBytes: 0 }, expected: 102 },
          { input: { typeArgsBytes: 32 }, expected: 134 },
        ],
      ),
      e(
        "Trace one increment",
        "counter",
        "Describe the full path from reading a counter cell to confirming its replacement.",
        "Find a live counter, decode state, build replacement and change, attach dependencies, preview, sign, broadcast and wait for commitment. Refresh live state after confirmation.",
      ),
      q(
        "Pending is not confirmed",
        "confirmation",
        "The RPC returns a transaction hash. Is its state change confirmed?",
        [
          "No; inspect transaction status",
          "Yes, always",
          "Only if the hash starts 0x",
        ],
        "No; inspect transaction status",
        "An accepted broadcast can remain pending, be rejected, or later be committed.",
      ),
      e(
        "Review your design",
        "counter",
        "Explain the difference between a learner sandbox passing, CKB-VM accepting, devnet confirmation, and testnet confirmation.",
        "Each is separate evidence: local logic, actual script validation, a local chain committing, and a public test chain committing. None proves mainnet deployment.",
      ),
      q(
        "Safe retry",
        "transactions",
        "What should happen after the counter input is consumed elsewhere?",
        [
          "Refresh and rebuild with a new explicit signature",
          "Keep replaying the old transaction forever",
          "Change the signed bytes silently",
        ],
        "Refresh and rebuild with a new explicit signature",
        "State changed. Rebuild against the new live cell and ask the wallet to authorize the new transaction.",
      ),
    ],
    checkpoint: c(
      "Counter application checkpoint",
      "counter",
      "Given {counter,capacity,fee,minCapacity} strings, return {nextCounter,outputCapacity} only when an increment is possible and the output meets minCapacity; otherwise null.",
      ts(
        "const n=BigInt(input.counter),c=BigInt(input.capacity)-BigInt(input.fee); return n>=0n&&n<18446744073709551615n&&c>=BigInt(input.minCapacity)?{nextCounter:(n+1n).toString(),outputCapacity:c.toString()}:null;",
      ),
      [
        {
          input: {
            counter: "9",
            capacity: "200",
            fee: "3",
            minCapacity: "102",
          },
          expected: { nextCounter: "10", outputCapacity: "197" },
        },
        {
          input: {
            counter: "9",
            capacity: "104",
            fee: "3",
            minCapacity: "102",
          },
          expected: null,
        },
      ],
    ),
  },
];
// These exercises explicitly revisit skills introduced in a different task family.
// Each concept needs two independent base exercises for mastery to be reachable.
const additionalConcepts: Record<string, string[]> = {
  "Cell foundations checkpoint": ["shannons"],
  "Lock or type?": ["locks"],
  "What does code_hash identify?": ["dependencies"],
  "Unknown or Dead?": ["cells", "indexer"],
  "Safe retry": ["cells", "indexer", "confirmation"],
  "Chain reads can be stale": ["confirmation"],
  "Trace one increment": ["confirmation"],
};
export const curriculum: LearningModule[] = moduleData.map((m, i) => {
  const id = `m${i + 1}`;
  const make = (x: Partial<Exercise>, index: number): Exercise => ({
    id: `${id}-${index}`,
    moduleId: id,
    title: "",
    kind: "quiz",
    language: "typescript",
    prompt: "",
    lesson: "",
    hints: [
      "Re-read the objective and identify the input and required output.",
      "Work through a small example by hand before changing the code.",
    ],
    sources,
    starter: "",
    solution: "",
    tests: [],
    version: 1,
    ...x,
    concepts: [
      ...(x.concepts || []),
      ...(additionalConcepts[x.title ?? ""] || []),
    ],
    ...evidenceFor(x.title ?? ""),
  });
  return {
    id,
    title: m.title,
    description: m.description,
    prerequisites: i ? [`m${i}`] : [],
    exercises: m.items.map((x, j) => make(x, j + 1)),
    checkpoint: { ...make(m.checkpoint, 11), kind: "checkpoint" },
  };
});
export const exercises = curriculum.flatMap((m) => [
  ...m.exercises,
  m.checkpoint,
]);
// Keyed by exercise title so that cutting or adding exercises never
// silently rebinds a transfer scenario to the wrong exercise.
const quizTransfers: Record<string, [string, string[]]> = {
  "Witnesses are evidence": [
    "A multisig lock needs authorization data for this particular transaction. Which field carries it?",
    ["A witness", "The already spent input cell data", "The cell capacity"],
  ],
  "Chain reads can be stale": [
    "You selected a cell from an earlier indexer snapshot. How do you avoid signing against stale state?",
    [
      "Query current live cells and rebuild the unsigned transaction",
      "Trust the old snapshot indefinitely",
      "Silently alter a signed transaction",
    ],
  ],
  "What survives a transaction?": [
    "A live cell stores version 3. After a committed update to version 4, which state is spendable?",
    [
      "The newly created version-4 output",
      "The consumed version-3 input",
      "Both versions can be spent",
    ],
  ],
  "Capacity versus balance": [
    "A cell that occupied 61 bytes gains 8 bytes of data. With scripts unchanged, what is its minimum capacity?",
    ["69 CKB", "61 CKB", "8 shannons"],
  ],
  "Who guards ownership?": [
    "Two cells have the same type script but different owners. What distinguishes who can spend each cell?",
    [
      "Their lock scripts and arguments",
      "Only their stored counter values",
      "Their position in the explorer",
    ],
  ],
  "Where does the fee go?": [
    "Inputs contain 198 CKB and outputs contain 197.999997 CKB. What fee does the difference represent?",
    ["300 shannons", "3 CKB", "0 shannons"],
  ],
  "Double consumption": [
    "Your wallet constructs two transactions referencing the same outpoint. After the first commits, what happens to that input?",
    [
      "It is spent and cannot fund the second transaction",
      "It remains live until both transactions commit",
      "It is reusable if the second fee is larger",
    ],
  ],
  "Outputs and output data": [
    "A transaction contains three outputs. Where is the data belonging to output index 2?",
    [
      "outputs_data index 2",
      "Inside the input at index 2",
      "In whichever witness is longest",
    ],
  ],
  "Lock or type?": [
    "A counter must increase by exactly one regardless of its owner. Where should that state-transition rule be enforced?",
    [
      "In the counter type script",
      "Only in the website button",
      "In the indexer search filter",
    ],
  ],
  "What does code_hash identify?": [
    "You know a script code_hash but not its hash_type. Can you determine how CKB locates its code?",
    [
      "No; the hash interpretation also needs hash_type",
      "Yes; args always contain the binary",
      "Yes; capacity chooses the hash interpretation",
    ],
  ],
  "Script success": [
    "All scripts except one return zero; the remaining script returns 7. Can the transaction pass script validation?",
    [
      "No; every required script group must succeed",
      "Yes; the majority succeeded",
      "Yes; nonzero means a warning",
    ],
  ],
  "What runs on CKB?": [
    "A native desktop Rust program passes its unit tests. What additional artifact does CKB-VM need?",
    [
      "A CKB-compatible RISC-V script binary",
      "The desktop executable unchanged",
      "Only a TypeScript declaration file",
    ],
  ],
  "Choose a data source": [
    "A transaction contains several unrelated type scripts. Which output source isolates the currently executing type group?",
    ["Source::GroupOutput", "All witnesses", "The transaction hash"],
  ],
  "Who computes the next state?": [
    "The counter validator sees input value 12. Who proposes an output value of 13?",
    [
      "The application constructing the transaction",
      "The validator rewriting the old cell",
      "The faucet editing the chain",
    ],
  ],
  "Pending is not confirmed": [
    "An explorer reports status proposed but no committed block. How should the app display the operation?",
    ["Waiting for commitment", "Confirmed and final", "Failed with certainty"],
  ],
  "Safe retry": [
    "Another transaction consumed your selected counter cell before signing. What is the next safe application step?",
    [
      "Load the new live state and build a new transaction for review",
      "Change signed bytes behind the wallet",
      "Treat the old input as live again",
    ],
  ],
  "Read a fee rejection": [
    "The node says: requiring a transaction fee of at least 1,205 shannons, but the fee provided is only 1,000. Your transaction has three outputs. What is the cheapest valid fix?",
    [
      "Reduce the change output by 205 shannons or more",
      "Remove a cell dep to shrink the transaction",
      "Wait for the fee rate to drop",
    ],
  ],
  "Who rounded my cell?": [
    "An SDK built a 93 CKB cell for 32 bytes of data under a 20-byte-args lock although you asked for 90 CKB. Which party would have rejected 90 CKB?",
    [
      "The node, with InsufficientCellCapacity, because 8 + 53 + 32 bytes occupy 93 CKB",
      "The wallet, because 90 is not a round number",
      "Nobody; 90 CKB is enough for 32 bytes",
    ],
  ],
  "Unknown or Dead?": [
    "Resolve failed Dead(OutPoint(0x7f...00000000)) came back for input 0. Which is the cause?",
    [
      "That cell was already consumed, by another transaction or by this one listing it twice",
      "This node has never indexed that transaction",
      "The lock script rejected the witness",
    ],
  ],
  "Which error code?": [
    "The same lock reports error code -3 instead of -31 on a transaction with an empty witnesses array. What does -3 mean?",
    [
      "A syscall failed: the script could not load the witness it needs",
      "The recovered key does not match",
      "The transaction is too large",
    ],
  ],
  "ScriptNotFound with the right code hash": [
    "A script with hash_type type resolves on mainnet but reports ScriptNotFound on your devnet with the same code_hash. Why?",
    [
      "No dep cell on this chain carries a type script with that hash; the code is deployed at different coordinates per network",
      "hash_type type is not allowed on devnets",
      "The args are wrong",
    ],
  ],
  "Which error comes first?": [
    "A transaction has an output one shannon under its occupied size and a lock script that would fail. What does the node report?",
    [
      "InsufficientCellCapacity: the capacity stage runs before scripts",
      "The script error: scripts run before capacity checks",
      "A fee error",
    ],
  ],
  "A safety rail, not a rule": [
    "A wallet refuses to show an output locked by a script it does not recognise, although the node accepts the transaction. Which layer made that decision?",
    [
      "The wallet, as a user-protection policy; consensus does not restrict lock scripts",
      "The node, by consensus rule",
      "The type script of the output",
    ],
  ],
  "Drain the counter": [
    "A token type script sums input amounts and output amounts but reads only the first output's data. What can an attacker do?",
    [
      "Mint tokens in a second output of the same type, which is never read",
      "Nothing; the sum check is complete",
      "Spend inputs without a signature",
    ],
  ],
};
export function getExercise(id: string): Exercise | undefined {
  const base = exercises.find((e) => e.id === id.replace(/-retry$/, ""));
  if (!base) return undefined;
  if (!id.endsWith("-retry")) return base;
  if (base.kind === "quiz") {
    const transfer = quizTransfers[base.title];
    if (!transfer)
      throw new Error(`No transfer scenario authored for "${base.title}"`);
    const [prompt, options] = transfer;
    return {
      ...base,
      id,
      variantOf: base.id,
      title: base.title + " · new scenario",
      prompt,
      options,
      answer: options[0],
      solution: options[0],
    };
  }
  // Reviewed transfer templates change the required task, not just test order.
  if (base.kind === "explain") return undefined;
  const task = base;
  if (task.language === "ckb")
    return {
      ...task,
      id,
      variantOf: base.id,
      title: "Transfer: a decreasing counter",
      prompt:
        "Write an 8-byte u64 counter type script requiring an exact decrement of one. Reject underflow, malformed data, and all other transitions.",
      solution: task.solution.replace("checked_add(1)", "checked_sub(1)"),
      starter: counterScript.replace(
        "if a.checked_add(1)==Some(b) {0} else {7}",
        "1",
      ),
      tests: [
        { input: { before: 8, after: 7 }, expected: true },
        { input: { before: 8, after: 9 }, expected: false },
        {
          input: { before: 0, after: "18446744073709551615" },
          expected: false,
        },
        { input: { before: 8, after: 7, malformed: true }, expected: false },
      ],
    };
  const solution =
    task.language === "typescript"
      ? task.solution.replace("export function solve", "function solveOne") +
        "\nexport function solve(input: any) { return {results: input.cases.map((item: any) => solveOne(item))}; }"
      : task.solution.replace("pub fn solve", "fn solve_one") +
        '\npub fn solve(input: Value) -> Value { json!({"results":input["cases"].as_array().unwrap().iter().map(|v|solve_one(v.clone())).collect::<Vec<_>>()}) }';
  return {
    ...task,
    id,
    kind: base.kind === "checkpoint" ? "checkpoint" : "code",
    variantOf: base.id,
    title: task.title + " · batch transfer",
    prompt:
      "Adapt this concept to a batch API. Input is {cases: [originalInput, ...]}. Return {results: [originalResult, ...]}, preserving order and handling an empty batch. Original operation: " +
      task.prompt,
    solution,
    tests: [
      {
        input: { cases: task.tests.map((t) => t.input) },
        expected: { results: task.tests.map((t) => t.expected) },
      },
      { input: { cases: [] }, expected: { results: [] } },
    ],
  };
}
// Authored options usually list the answer first. Place it at a stable,
// id-derived position so option order cannot reveal the key.
function presentedOptions(e: Exercise) {
  if (!e.options || !e.answer || !e.options.includes(e.answer))
    return e.options;
  let hash = 2166136261;
  for (const ch of e.id) hash = Math.imul(hash ^ ch.charCodeAt(0), 16777619);
  const distractors = e.options.filter((o) => o !== e.answer);
  const at = (hash >>> 0) % e.options.length;
  return [...distractors.slice(0, at), e.answer, ...distractors.slice(at)];
}
export function publicExercise(e: Exercise): PublicExercise {
  const { answer, solution, tests, ...safe } = e;
  const sample =
    e.kind !== "quiz" && e.kind !== "explain" ? tests[0] : undefined;
  return {
    ...safe,
    options: presentedOptions(e),
    ...(sample ? { sampleInput: JSON.stringify(sample.input) } : {}),
  };
}
export function gradeObjective(e: Exercise, answer: unknown) {
  const passed =
    e.kind === "quiz" && typeof answer === "string" && answer === e.answer;
  return {
    passed,
    feedback: passed
      ? "Correct. Now apply the idea in code."
      : "Not quite. Revisit the concept and try another explanation.",
    mode: "objective",
  };
}
