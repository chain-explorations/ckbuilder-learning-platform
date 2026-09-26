import test from "node:test";
import assert from "node:assert/strict";
import { capacityTrace } from "../src/lib/capacity-trace";
test("capacity trace explains a sample cell without treating it as a grade", () => {
  assert.deepEqual(
    capacityTrace({ dataBytes: 0, lockArgsBytes: 20, typeArgsBytes: null }),
    { base: 8, lock: 53, data: 0, type: 0, total: 61 },
  );
  assert.deepEqual(
    capacityTrace({ dataBytes: 8, lockArgsBytes: 20, typeArgsBytes: 4 }),
    { base: 8, lock: 53, data: 8, type: 37, total: 106 },
  );
  assert.equal(
    capacityTrace({ dataBytes: -1, lockArgsBytes: 20, typeArgsBytes: null }),
    null,
  );
});
