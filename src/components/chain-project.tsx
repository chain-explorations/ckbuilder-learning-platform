"use client";
import { useEffect, useState } from "react";
import { ccc } from "@ckb-ccc/connector-react";
import { ArrowRight, Layers, RefreshCw } from "lucide-react";
import { api } from "./platform";
import ProjectPortfolio from "./project-portfolio";
export default function ChainProject({
  authenticated,
  notify,
}: {
  authenticated: boolean;
  notify: (s: string) => void;
}) {
  const signer = ccc.useSigner();
  const [state, setState] = useState<any>(null),
    [next, setNext] = useState("1"),
    [busy, setBusy] = useState(false),
    [prepared, setPrepared] = useState<{
      tx: ccc.Transaction;
      fee: string;
      address: string;
    } | null>(null),
    [hash, setHash] = useState("");
  async function load() {
    if (authenticated) {
      const data = await api("integration");
      setState(data);
      setNext(
        data.project ? (BigInt(data.project.value) + 1n).toString() : "1",
      );
    }
  }
  useEffect(() => {
    load().catch((e) => notify(e.message));
  }, [authenticated]);
  async function action(action: string) {
    setBusy(true);
    try {
      await api("integration", { action, nextValue: next });
      await load();
      notify("The counter transaction is committed on your local devnet.");
    } catch (e) {
      notify((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function prepare() {
    if (!signer) {
      notify("Connect the wallet you used to sign in.");
      return;
    }
    if (signer.client.addressPrefix !== "ckt") {
      notify("Select CKB testnet in your wallet.");
      return;
    }
    setBusy(true);
    try {
      const { marker } = await api("integration/testnet-challenge", {});
      const address = await signer.getRecommendedAddressObj();
      const tx = ccc.Transaction.from({
        outputs: [{ capacity: ccc.fixedPointFrom(200), lock: address.script }],
        outputsData: [marker],
      });
      await tx.completeInputsByCapacity(signer);
      await tx.completeFeeBy(signer, 1000);
      setPrepared({
        tx,
        fee: ccc.fixedPointToString(await tx.getFee(signer.client)),
        address: address.toString(),
      });
    } catch (e) {
      notify((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function sign() {
    if (!prepared || !signer) return;
    setBusy(true);
    try {
      const txHash = await signer.sendTransaction(prepared.tx);
      setHash(txHash);
      setPrepared(null);
      notify(
        "Broadcast to testnet. Verify confirmation when the transaction is committed.",
      );
    } catch (e) {
      notify((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function verify() {
    setBusy(true);
    try {
      await api("integration/testnet-receipt", { txHash: hash });
      await load();
      notify("Testnet commitment verified.");
    } catch (e) {
      notify((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="card chain-project">
      <p className="eyebrow">CAPSTONE · REAL CHAIN EVIDENCE</p>
      <h2>Bring your counter to life.</h2>
      <p>
        Use the local development chain to create a counter and propose its next
        value. The Rust type script validates the transition; a receipt appears
        only after commitment.
      </p>
      {!authenticated ? (
        <p>Sign in to keep a project and its receipts.</p>
      ) : (
        <>
          <div className="chain-controls">
            <span className="pill">
              <Layers size={14} />{" "}
              {state?.project
                ? "Counter: " + state.project.value
                : "No counter yet"}
            </span>
            {!state?.ready && (
              <p className="help">
                Devnet needs its node and deployed counter script. See the setup
                guide.
              </p>
            )}
            {state?.project ? (
              <>
                <label>
                  Proposed next counter
                  <input
                    aria-label="Proposed next counter"
                    inputMode="numeric"
                    value={next}
                    onChange={(e) => setNext(e.target.value)}
                  />
                </label>
                <button
                  className="button dark"
                  disabled={busy || !state.ready}
                  onClick={() => action("increment")}
                >
                  Commit increment <ArrowRight size={14} />
                </button>
              </>
            ) : (
              <button
                className="button dark"
                disabled={busy || !state?.ready}
                onClick={() => action("create")}
              >
                Create on devnet
              </button>
            )}
            <button
              className="text-button"
              onClick={() => load().catch((e) => notify(e.message))}
            >
              <RefreshCw size={14} /> Refresh receipts
            </button>
          </div>
          <p className="help">
            Local fixture funds only. This is devnet execution, not a public
            testnet transaction. Chain operations do not add competitive XP.
          </p>
          <div className="receipt-list">
            {state?.receipts?.map((r: any) => (
              <div key={r.tx_hash}>
                <b>
                  {r.network} · committed in block {r.block_number}
                </b>
                <code>{r.tx_hash}</code>
                {r.value && <small>Counter value {r.value}</small>}
              </div>
            ))}
          </div>
          {state?.project && BigInt(state.project.value) > 0n && (
            <details>
              <summary>Optional: record completion on CKB testnet</summary>
              <p>
                Create a 200 CKB cell owned by your wallet with a random
                completion marker. Testnet funds and a wallet signature are
                required; the local project is complete without this step.
              </p>
              <button
                className="button outlined"
                disabled={busy}
                onClick={prepare}
              >
                Prepare testnet transaction
              </button>
              {prepared && (
                <div className="lesson-note">
                  <div>
                    <b>Review before signing</b>
                    <p>
                      Network: CKB testnet · Cell capacity: 200 CKB · Fee:{" "}
                      {prepared.fee} CKB
                    </p>
                    <code>{prepared.address}</code>
                    <p>
                      All outputs belong to your wallet. The marker contains no
                      alias or learner history.
                    </p>
                    <button
                      className="button dark"
                      disabled={busy}
                      onClick={sign}
                    >
                      Sign and broadcast with wallet
                    </button>
                    <button
                      className="text-button"
                      onClick={() => setPrepared(null)}
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}
              <label>
                Transaction hash
                <input
                  value={hash}
                  onChange={(e) => setHash(e.target.value)}
                  placeholder="0x…"
                />
              </label>
              <button
                className="button outlined"
                disabled={busy || !hash}
                onClick={verify}
              >
                Verify testnet confirmation
              </button>
            </details>
          )}
          {state?.project && BigInt(state.project.value) > 0n && (
            <ProjectPortfolio notify={notify} />
          )}
        </>
      )}
    </section>
  );
}
