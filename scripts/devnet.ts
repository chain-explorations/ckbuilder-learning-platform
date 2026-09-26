/** A workspace-local chain. Never changes offckb's global configuration. */
import { cp, mkdir, readFile, writeFile, access } from "node:fs/promises";
import { resolve } from "node:path";
import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
const root = resolve("artifacts/devnet"),
  version = "0.208.0";
await mkdir(root, { recursive: true });
let binary = process.env.CKB_BINARY;
if (!binary) {
  const target =
    process.platform === "darwin"
      ? process.arch === "arm64"
        ? "aarch64-apple-darwin"
        : "x86_64-apple-darwin"
      : process.platform === "linux"
        ? process.arch === "arm64"
          ? "aarch64-unknown-linux-gnu"
          : "x86_64-unknown-linux-gnu"
        : null;
  if (!target)
    throw new Error(
      "Set CKB_BINARY to an official CKB executable on this platform.",
    );
  const extension = process.platform === "darwin" ? "zip" : "tar.gz";
  const name = `ckb_v${version}_${target}`;
  binary = resolve(root, name, "ckb");
  try {
    await access(binary);
  } catch {
    const response = await fetch(
      `https://api.github.com/repos/nervosnetwork/ckb/releases/tags/v${version}`,
    );
    if (!response.ok)
      throw new Error("Could not retrieve the official CKB release.");
    const release = (await response.json()) as {
      assets: { name: string; browser_download_url: string; digest?: string }[];
    };
    const asset = release.assets.find((a) => a.name === `${name}.${extension}`);
    if (!asset?.digest?.startsWith("sha256:"))
      throw new Error(
        "No release checksum available. Install CKB manually and set CKB_BINARY.",
      );
    const download = await fetch(asset.browser_download_url);
    if (!download.ok) throw new Error("CKB download failed.");
    const data = Buffer.from(await download.arrayBuffer());
    if (
      "sha256:" + createHash("sha256").update(data).digest("hex") !==
      asset.digest
    )
      throw new Error("CKB checksum mismatch.");
    const archive = resolve(root, asset.name);
    await writeFile(archive, data);
    await new Promise<void>((ok, no) => {
      const p = spawn(
        extension === "zip" ? "unzip" : "tar",
        extension === "zip"
          ? ["-q", archive, "-d", root]
          : ["-xzf", archive, "-C", root],
        { stdio: "inherit" },
      );
      p.on("exit", (code) =>
        code === 0 ? ok() : no(new Error("Archive extraction failed")),
      );
    });
  }
}
const chain = resolve(root, "chain");
try {
  await access(resolve(chain, "ckb.toml"));
} catch {
  await cp(resolve("node_modules/@offckb/cli/ckb/devnet"), chain, {
    recursive: true,
  });
  const config = resolve(chain, "ckb.toml");
  await writeFile(
    config,
    (await readFile(config, "utf8")).replace(
      "/ip4/0.0.0.0/tcp/8115",
      "/ip4/127.0.0.1/tcp/8115",
    ),
  );
  const miner = resolve(chain, "ckb-miner.toml");
  await writeFile(
    miner,
    (await readFile(miner, "utf8")).replace(
      "http://ckb:8114/",
      "http://127.0.0.1:8114/",
    ),
  );
}
const children = ["run", "miner"].map((command) =>
  spawn(binary!, ["-C", chain, command], { stdio: "inherit" }),
);
function stop() {
  children.forEach((p) => p.kill("SIGTERM"));
}
process.on("SIGINT", stop);
process.on("SIGTERM", stop);
children.forEach((p) =>
  p.on("exit", (code) => {
    if (code) stop();
  }),
);
console.log(
  "Local CKB devnet: http://127.0.0.1:8114. Data stays in artifacts/devnet. Ctrl-C stops both processes.",
);
