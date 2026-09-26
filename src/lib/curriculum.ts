import type {
  Exercise,
  LearningModule,
  PublicExercise,
  Language,
} from "./types";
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
    lesson,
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
    lesson: prompt,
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
    lesson: prompt,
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
      c(
        "Find spendable state",
        "cells",
        "Given cells with {id, live}, return only live cell IDs, preserving order.",
        ts("return input.filter((c:any)=>c.live).map((c:any)=>c.id);"),
        [
          {
            input: [
              { id: "a", live: false },
              { id: "b", live: true },
            ],
            expected: ["b"],
          },
          { input: [], expected: [] },
        ],
      ),
      q(
        "Who guards ownership?",
        "locks",
        "Which script is required on every cell?",
        ["Lock script", "Type script", "Both are optional"],
        "Lock script",
        "The lock script controls spending. A type script is optional and can constrain state transitions.",
      ),
      c(
        "Repair a capacity check",
        "capacity",
        "Return whether capacity >= occupiedBytes * 100000000. capacity is a shannon string. Equality is allowed.",
        ts(
          "return BigInt(input.capacity)>=BigInt(input.occupiedBytes)*100000000n;",
        ),
        [
          {
            input: { capacity: "6100000000", occupiedBytes: 61 },
            expected: true,
          },
          {
            input: { capacity: "6099999999", occupiedBytes: 61 },
            expected: false,
          },
        ],
      ),
      e(
        "Bytes are not free",
        "capacity",
        "Explain why adding 32 data bytes can make a previously valid cell underfunded.",
        "Stored bytes increase occupied capacity. Adding 32 bytes requires another 32 CKB of capacity, independently of transaction fees.",
      ),
      c(
        "Budget a collection",
        "capacity",
        "Given occupied byte counts for several cells, return their total required CKB.",
        ts("return input.reduce((a:number,b:number)=>a+b,0);"),
        [
          { input: [61, 93, 130], expected: 284 },
          { input: [], expected: 0 },
        ],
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
      c(
        "Select enough inputs",
        "transactions",
        "Select input IDs in given order until capacity covers target. Return null if insufficient. Capacities and target are shannon strings.",
        ts(
          "let n=0n; const ids=[]; for(const c of input.cells){if(n>=BigInt(input.target))break; n+=BigInt(c.capacity); ids.push(c.id);} return n>=BigInt(input.target)?ids:null;",
        ),
        [
          {
            input: {
              cells: [
                { id: "a", capacity: "40" },
                { id: "b", capacity: "70" },
              ],
              target: "80",
            },
            expected: ["a", "b"],
          },
          { input: { cells: [], target: "1" }, expected: null },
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
        "Spot duplicate outpoints",
        "transactions",
        "Return true when an array of outpoint strings contains a duplicate.",
        ts("return new Set(input).size!==input.length;"),
        [
          { input: ["a:0", "b:0", "a:0"], expected: true },
          { input: ["a:0", "a:1"], expected: false },
        ],
      ),
      c(
        "Fee-rate rounding",
        "fees",
        "Calculate ceil(sizeBytes * rateShannonsPerKB / 1000). Return an integer.",
        ts("return Math.ceil(input.sizeBytes*input.rateShannonsPerKB/1000);"),
        [
          {
            input: { sizeBytes: 1001, rateShannonsPerKB: 1000 },
            expected: 1001,
          },
          { input: { sizeBytes: 1, rateShannonsPerKB: 100 }, expected: 1 },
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
      c(
        "Validate output alignment",
        "transactions",
        "Return whether outputs and outputsData arrays have equal length.",
        ts("return input.outputs.length===input.outputsData.length;"),
        [
          {
            input: { outputs: [1, 2], outputsData: ["0x", "0x"] },
            expected: true,
          },
          { input: { outputs: [1], outputsData: [] }, expected: false },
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
      c(
        "Group equal scripts",
        "scripts",
        "Given scripts {codeHash,hashType,args}, return the number of distinct full scripts.",
        ts(
          "return new Set(input.map((s:any)=>JSON.stringify([s.codeHash,s.hashType,s.args]))).size;",
        ),
        [
          {
            input: [
              { codeHash: "a", hashType: "type", args: "1" },
              { codeHash: "a", hashType: "type", args: "2" },
            ],
            expected: 2,
          },
          { input: [], expected: 0 },
        ],
      ),
      e(
        "Witnesses are evidence",
        "witnesses",
        "Explain why a signature belongs in witnesses rather than in an input cell being modified.",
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
      c(
        "Read witness coverage",
        "witnesses",
        "Given {inputCount,witnesses}, return indexes of input positions without a witness entry. This is a structural exercise, not a universal consensus rule.",
        ts(
          "return Array.from({length:input.inputCount},(_,i)=>i).filter(i=>input.witnesses[i]===undefined);",
        ),
        [
          { input: { inputCount: 3, witnesses: ["0x", "0x"] }, expected: [2] },
          { input: { inputCount: 0, witnesses: [] }, expected: [] },
        ],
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
      c(
        "Diagnose an exit code",
        "scripts",
        "Given an integer exit code, return accepted for zero and rejected otherwise.",
        ts('return input===0?"accepted":"rejected";'),
        [
          { input: 0, expected: "accepted" },
          { input: 7, expected: "rejected" },
          { input: -1, expected: "rejected" },
        ],
      ),
      c(
        "Validate the counter transition",
        "counter",
        "Given {before,after}, return whether after equals before + 1. Both are integer decimal strings bounded to u64; reject overflow.",
        ts(
          "const a=BigInt(input.before),b=BigInt(input.after); return a>=0n&&a<18446744073709551615n&&b===a+1n;",
        ),
        [
          { input: { before: "41", after: "42" }, expected: true },
          { input: { before: "41", after: "43" }, expected: false },
          {
            input: { before: "18446744073709551615", after: "0" },
            expected: false,
          },
        ],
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
      q(
        "A connection is not a session",
        "wallets",
        "What proves wallet control during login?",
        ["A verified signed challenge", "A pasted address", "A balance query"],
        "A verified signed challenge",
        "The server must verify a challenge signature and bind it to the claimed identity.",
      ),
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
      e(
        "Chain reads can be stale",
        "indexer",
        "Explain why an indexed live cell can become unavailable between reading it and broadcasting a transaction.",
        "Another transaction can consume it. Re-query and rebuild rather than repeatedly signing stale inputs.",
      ),
      c(
        "Choose cells for a lock",
        "indexer",
        "Filter cells by exact lockHash and live status. Return IDs.",
        ts(
          "return input.cells.filter((c:any)=>c.live&&c.lockHash===input.lockHash).map((c:any)=>c.id);",
        ),
        [
          {
            input: {
              lockHash: "a",
              cells: [
                { id: "1", live: true, lockHash: "a" },
                { id: "2", live: false, lockHash: "a" },
                { id: "3", live: true, lockHash: "b" },
              ],
            },
            expected: ["1"],
          },
        ],
      ),
      q(
        "Read-only versus signing",
        "wallets",
        "Should a tutorial send a transaction when a learner clicks Run?",
        [
          "No, signing and sending need an explicit separate action",
          "Yes, always",
          "Only on mainnet",
        ],
        "No, signing and sending need an explicit separate action",
        "Running a calculation and authorizing an on-chain write are separate operations.",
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
      c(
        "Read little-endian state",
        "serialization",
        "Given an array of 8 byte values, return its unsigned little-endian integer as a decimal string.",
        ts(
          "let n=0n; for(let i=7;i>=0;i--)n=(n<<8n)+BigInt(input[i]); return n.toString();",
        ),
        [
          { input: [42, 0, 0, 0, 0, 0, 0, 0], expected: "42" },
          { input: [0, 1, 0, 0, 0, 0, 0, 0], expected: "256" },
        ],
      ),
      e(
        "A trustworthy signing preview",
        "wallets",
        "Explain why displaying a destination address is not enough for a trustworthy signing preview.",
        "The entire transaction matters: outputs, amounts, change, fees, network and script effects must match the intended action.",
      ),
      q(
        "Where is the private key?",
        "wallets",
        "Where should a wallet-login platform store the learner private key?",
        [
          "Nowhere; signing stays in the wallet",
          "In its database",
          "In localStorage",
        ],
        "Nowhere; signing stays in the wallet",
        "A server verifies signatures without receiving the private key.",
      ),
      c(
        "Format CKB for display",
        "ccc",
        "Import CCC. Format a shannon decimal string with ccc.fixedPointToString.",
        `import { ccc } from '@ckb-ccc/core';\nexport function solve(input: string){return ccc.fixedPointToString(BigInt(input));}`,
        [
          { input: "6150000000", expected: "61.5" },
          { input: "1", expected: "0.00000001" },
        ],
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
      c(
        "Rust: add capacity",
        "rust",
        "Read a JSON array of nonnegative integers and return their sum using serde_json::json!.",
        rust(
          "json!(input.as_array().unwrap().iter().map(|v|v.as_u64().unwrap()).sum::<u64>())",
        ),
        [
          { input: [61, 93], expected: 154 },
          { input: [], expected: 0 },
        ],
        "rust",
      ),
      c(
        "Rust: checked increment",
        "counter",
        "Read a u64 integer represented as a JSON string. Return its increment as a JSON string, or null on overflow.",
        rust(
          "match input.as_str().unwrap().parse::<u64>().unwrap().checked_add(1){Some(n)=>json!(n.to_string()),None=>Value::Null}",
        ),
        [
          { input: "41", expected: "42" },
          { input: "18446744073709551615", expected: null },
        ],
        "rust",
      ),
      e(
        "Why checked arithmetic?",
        "rust",
        "Explain why unchecked counter overflow would violate a state-transition rule.",
        "A wraparound can turn the maximum value into zero. checked_add makes overflow an explicit rejection.",
      ),
      q(
        "Result handles failure",
        "rust",
        "Which Rust construct represents success or an error?",
        ["Result<T, E>", "bool only", "String always"],
        "Result<T, E>",
        "Handle syscall errors explicitly; do not treat missing data as successful validation.",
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
      c(
        "Interpret status",
        "confirmation",
        "Map pending/proposed to waiting, committed to confirmed, rejected to failed, and everything else to unknown.",
        ts(
          'return input==="committed"?"confirmed":input==="rejected"?"failed":["pending","proposed"].includes(input)?"waiting":"unknown";',
        ),
        [
          { input: "pending", expected: "waiting" },
          { input: "committed", expected: "confirmed" },
          { input: "missing", expected: "unknown" },
        ],
      ),
      c(
        "Reject a stale input",
        "counter",
        "Given {expectedOutPoint,currentOutPoint}, return whether rebuilding is necessary.",
        ts("return input.expectedOutPoint!==input.currentOutPoint;"),
        [
          {
            input: { expectedOutPoint: "a:0", currentOutPoint: "b:0" },
            expected: true,
          },
          {
            input: { expectedOutPoint: "a:0", currentOutPoint: "a:0" },
            expected: false,
          },
        ],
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
      c(
        "Build a counter transition",
        "counter",
        "Given {counter,capacity,fee} decimal strings, return {nextCounter,outputCapacity}. Return null on u64 overflow or negative capacity.",
        ts(
          "const n=BigInt(input.counter),capacity=BigInt(input.capacity)-BigInt(input.fee);return n<0n||n>=18446744073709551615n||capacity<0n?null:{nextCounter:(n+1n).toString(),outputCapacity:capacity.toString()};",
        ),
        [
          {
            input: { counter: "41", capacity: "20000000000", fee: "1000" },
            expected: { nextCounter: "42", outputCapacity: "19999999000" },
          },
          {
            input: { counter: "18446744073709551615", capacity: "1", fee: "0" },
            expected: null,
          },
        ],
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
export const curriculum: LearningModule[] = moduleData.map((m, i) => {
  const id = `m${i + 1}`;
  const make = (x: Partial<Exercise>, index: number): Exercise => ({
    id: `${id}-${index}`,
    moduleId: id,
    title: "",
    kind: "quiz",
    language: "typescript",
    concepts: [],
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
const quizTransfers: Record<string, [string, string[]]> = {
  "m1-1": [
    "A live cell stores version 3. After a committed update to version 4, which state is spendable?",
    [
      "The newly created version-4 output",
      "The consumed version-3 input",
      "Both versions can be spent",
    ],
  ],
  "m1-3": [
    "A cell that occupied 61 bytes gains 8 bytes of data. With scripts unchanged, what is its minimum capacity?",
    ["69 CKB", "61 CKB", "8 shannons"],
  ],
  "m1-7": [
    "Two cells have the same type script but different owners. What distinguishes who can spend each cell?",
    [
      "Their lock scripts and arguments",
      "Only their stored counter values",
      "Their position in the explorer",
    ],
  ],
  "m2-1": [
    "Inputs contain 198 CKB and outputs contain 197.999997 CKB. What fee does the difference represent?",
    ["300 shannons", "3 CKB", "0 shannons"],
  ],
  "m2-4": [
    "Your wallet constructs two transactions referencing the same outpoint. After the first commits, what happens to that input?",
    [
      "It is spent and cannot fund the second transaction",
      "It remains live until both transactions commit",
      "It is reusable if the second fee is larger",
    ],
  ],
  "m2-8": [
    "A transaction contains three outputs. Where is the data belonging to output index 2?",
    [
      "outputs_data index 2",
      "Inside the input at index 2",
      "In whichever witness is longest",
    ],
  ],
  "m3-1": [
    "A counter must increase by exactly one regardless of its owner. Where should that state-transition rule be enforced?",
    [
      "In the counter type script",
      "Only in the website button",
      "In the indexer search filter",
    ],
  ],
  "m3-4": [
    "You know a script code_hash but not its hash_type. Can you determine how CKB locates its code?",
    [
      "No; the hash interpretation also needs hash_type",
      "Yes; args always contain the binary",
      "Yes; capacity chooses the hash interpretation",
    ],
  ],
  "m3-6": [
    "All scripts except one return zero; the remaining script returns 7. Can the transaction pass script validation?",
    [
      "No; every required script group must succeed",
      "Yes; the majority succeeded",
      "Yes; nonzero means a warning",
    ],
  ],
  "m4-1": [
    "The server sends a fresh domain-bound login challenge. What provides proof of wallet control?",
    [
      "A valid wallet signature over that challenge",
      "A wallet address pasted into an input",
      "A browser flag saying connected",
    ],
  ],
  "m4-5": [
    "A lesson needs to inspect an existing transaction status. Which operation is sufficient?",
    [
      "A read-only RPC query",
      "A funded transaction to the lesson author",
      "Exporting the wallet private key",
    ],
  ],
  "m4-9": [
    "A browser code example needs to create an unsigned transaction. Which secret belongs in its source?",
    [
      "None; the wallet retains signing secrets",
      "The wallet seed phrase",
      "The platform session cookie",
    ],
  ],
  "m5-1": [
    "A native desktop Rust program passes its unit tests. What additional artifact does CKB-VM need?",
    [
      "A CKB-compatible RISC-V script binary",
      "The desktop executable unchanged",
      "Only a TypeScript declaration file",
    ],
  ],
  "m5-5": [
    "A syscall returns Result::Err for missing cell data. What should a validator do?",
    [
      "Handle the error and reject when required data is absent",
      "Assume the data is valid without reading it",
      "Ignore the result and always return success",
    ],
  ],
  "m5-9": [
    "A transaction contains several unrelated type scripts. Which output source isolates the currently executing type group?",
    ["Source::GroupOutput", "All witnesses", "The transaction hash"],
  ],
  "m6-1": [
    "The counter validator sees input value 12. Who proposes an output value of 13?",
    [
      "The application constructing the transaction",
      "The validator rewriting the old cell",
      "The faucet editing the chain",
    ],
  ],
  "m6-5": [
    "An explorer reports status proposed but no committed block. How should the app display the operation?",
    ["Waiting for commitment", "Confirmed and final", "Failed with certainty"],
  ],
  "m6-9": [
    "Another transaction consumed your selected counter cell before signing. What is the next safe application step?",
    [
      "Load the new live state and build a new transaction for review",
      "Change signed bytes behind the wallet",
      "Treat the old input as live again",
    ],
  ],
};
export function getExercise(id: string): Exercise | undefined {
  const base = exercises.find((e) => e.id === id.replace(/-retry$/, ""));
  if (!base) return undefined;
  if (!id.endsWith("-retry")) return base;
  if (base.kind === "quiz") {
    const [prompt, options] = quizTransfers[base.id];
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
export function publicExercise(e: Exercise): PublicExercise {
  const { answer, solution, tests, ...safe } = e;
  return safe;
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
