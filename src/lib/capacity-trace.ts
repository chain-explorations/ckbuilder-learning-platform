/** Educational sample-input trace. It does not inspect hidden grading cases. */
export function capacityTrace(input: unknown) {
  if (!input || typeof input !== "object") return null;
  const data = input as Record<string, unknown>;
  const dataBytes = data.dataBytes;
  const lockArgsBytes = data.lockArgsBytes;
  const typeArgsBytes = data.typeArgsBytes;
  if (
    ![dataBytes, lockArgsBytes].every(
      (v) => Number.isSafeInteger(v) && Number(v) >= 0,
    )
  )
    return null;
  if (
    typeArgsBytes !== null &&
    !(Number.isSafeInteger(typeArgsBytes) && Number(typeArgsBytes) >= 0)
  )
    return null;
  const type = typeArgsBytes === null ? 0 : 33 + Number(typeArgsBytes);
  const total = 8 + 33 + Number(lockArgsBytes) + Number(dataBytes) + type;
  if (!Number.isSafeInteger(total)) return null;
  return {
    base: 8,
    lock: 33 + Number(lockArgsBytes),
    data: Number(dataBytes),
    type,
    total,
  };
}
