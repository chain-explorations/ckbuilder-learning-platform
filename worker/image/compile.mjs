import { build } from "esbuild";
import { fileURLToPath } from "node:url";
import { resolve, dirname } from "node:path";
await build({
  entryPoints: ["/submission/main.ts"],
  bundle: true,
  platform: "node",
  format: "esm",
  outfile: "/work/solution.mjs",
  logLevel: "silent",
  plugins: [
    {
      name: "source-boundary",
      setup(b) {
        b.onResolve({ filter: /.*/ }, (args) => {
          if (args.path === "@ckb-ccc/core")
            return {
              path: fileURLToPath(import.meta.resolve("@ckb-ccc/core")),
              external: true,
            };
          if (args.kind === "entry-point") return;
          if (!args.path.startsWith("."))
            return {
              errors: [
                {
                  text: "Only local source imports and @ckb-ccc/core are supported.",
                },
              ],
            };
          const path = resolve(args.resolveDir, args.path);
          if (!path.startsWith("/submission/"))
            return { errors: [{ text: "Import is outside your workspace." }] };
          return;
        });
      },
    },
  ],
});
