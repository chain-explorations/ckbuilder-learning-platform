import { readFileSync } from "node:fs";
const input = JSON.parse(readFileSync(0, "utf8"));
const write = process.stdout.write.bind(process.stdout);
// Never consume learner-provided grading flags. Only the parent compares the returned JSON.
console.log = (...x) => console.error(...x);
const { solve } = await import("/work/solution.mjs");
const result = await solve(input);
write(JSON.stringify(result));
