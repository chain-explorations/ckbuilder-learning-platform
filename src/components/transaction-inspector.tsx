"use client";
export default function TransactionInspector({ output }: { output: string }) {
  let value: any;
  try {
    value = JSON.parse(output);
  } catch {
    return (
      <p>
        Return a JSON transaction from your preview to inspect its cells. Logs
        appear in Console. No chain execution is implied.
      </p>
    );
  }
  const tx = value?.transaction || value;
  if (!Array.isArray(tx?.outputs) || !Array.isArray(tx?.inputs))
    return (
      <>
        <b>Data inspector · educational view</b>
        <pre>{JSON.stringify(value, null, 2)}</pre>
      </>
    );
  const data = tx.outputsData || tx.outputs_data || [];
  const bytes = (hex: unknown) =>
    typeof hex === "string" && /^0x([0-9a-f]{2})*$/i.test(hex)
      ? (hex.length - 2) / 2
      : null;
  const scriptBytes = (script: any) =>
    script && bytes(script.args) !== null ? 33 + bytes(script.args)! : null;
  return (
    <div className="transaction-inspector">
      <b>Transaction inspector · educational view</b>
      <p>
        {tx.inputs.length} inputs → {tx.outputs.length} outputs ·{" "}
        {(tx.cellDeps || tx.cell_deps || []).length} dependencies ·{" "}
        {(tx.witnesses || []).length} witnesses
      </p>
      {tx.outputs.map((cell: any, i: number) => {
        const lock = scriptBytes(cell.lock),
          type = cell.type ? scriptBytes(cell.type) : 0,
          payload = bytes(data[i]);
        const minimum =
          lock === null || type === null || payload === null
            ? null
            : 8 + lock + type + payload;
        let capacity: bigint | null = null;
        try {
          capacity = BigInt(cell.capacity);
        } catch {}
        return (
          <section key={i}>
            <b>Output {i}</b>
            <p>
              Capacity:{" "}
              {capacity === null
                ? "unknown"
                : (Number(capacity) / 1e8).toLocaleString(undefined, {
                    maximumFractionDigits: 8,
                  }) + " CKB"}{" "}
              · Data: {payload ?? "unknown"} bytes
            </p>
            {minimum !== null && (
              <p
                className={
                  capacity !== null && capacity < BigInt(minimum) * 100000000n
                    ? "error"
                    : ""
                }
              >
                Occupied minimum: {minimum} CKB
                {capacity !== null && capacity < BigInt(minimum) * 100000000n
                  ? " · underfunded"
                  : ""}
              </p>
            )}
            <small>
              Lock: {cell.lock?.hashType || cell.lock?.hash_type || "unknown"} ·{" "}
              {cell.type ? "Type script present" : "No type script"}
            </small>
          </section>
        );
      })}
      <p className="help">
        Fee and input ownership require resolved input cells. This view makes no
        claim of chain validity.
      </p>
      <details>
        <summary>Raw transaction</summary>
        <pre>{JSON.stringify(tx, null, 2)}</pre>
      </details>
    </div>
  );
}
