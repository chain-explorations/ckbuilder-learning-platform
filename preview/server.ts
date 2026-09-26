import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { build } from "esbuild";
import { posix } from "node:path";
const origin = process.env.APP_ORIGIN || "http://localhost:3026",
  port = Number(process.env.PREVIEW_PORT || 3027),
  preview =
    process.env.NEXT_PUBLIC_PREVIEW_ORIGIN || `http://localhost:${port}`;
const vendor = await build({
  stdin: {
    contents: "export {ccc} from '@ckb-ccc/core';",
    resolveDir: process.cwd(),
  },
  bundle: true,
  format: "esm",
  platform: "browser",
  write: false,
});
createServer(async (req, res) => {
  res.setHeader(
    "Content-Security-Policy",
    `default-src 'none'; script-src 'self' 'unsafe-inline' blob:; worker-src blob:; connect-src 'self'; frame-ancestors ${origin}`,
  );
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Cache-Control", "no-store");
  if (req.url === "/vendor.mjs") {
    res.setHeader("Content-Type", "text/javascript");
    res.end(vendor.outputFiles[0].text);
    return;
  }
  if (req.url === "/compile" && req.method === "POST") {
    let body = "";
    try {
      for await (const chunk of req) {
        body += chunk;
        if (body.length > 500000)
          throw new Error("Source exceeds preview limit.");
      }
      const files: Record<string, string> = JSON.parse(body);
      if (Object.keys(files).length > 20) throw new Error("Too many files.");
      const built = await build({
        entryPoints: ["main.ts"],
        bundle: true,
        write: false,
        platform: "browser",
        format: "esm",
        logLevel: "silent",
        plugins: [
          {
            name: "in-memory-only",
            setup(b) {
              b.onResolve({ filter: /.*/ }, (a) => {
                if (a.path === "@ckb-ccc/core")
                  return { path: preview + "/vendor.mjs", external: true };
                const name =
                  a.kind === "entry-point"
                    ? a.path
                    : posix.normalize(
                        posix.join(posix.dirname(a.importer), a.path),
                      );
                if (a.kind !== "entry-point" && !a.path.startsWith("."))
                  return {
                    errors: [
                      {
                        text: "Only local files and @ckb-ccc/core can be imported.",
                      },
                    ],
                  };
                const path = files[name] !== undefined ? name : name + ".ts";
                if (path.startsWith("../") || files[path] === undefined)
                  return {
                    errors: [
                      {
                        text:
                          "File is outside the workspace or missing: " + path,
                      },
                    ],
                  };
                return { path, namespace: "workspace" };
              });
              b.onLoad({ filter: /.*/, namespace: "workspace" }, (a) => ({
                contents: files[a.path],
                loader: "ts",
              }));
            },
          },
        ],
      });
      res.setHeader("Content-Type", "application/json");
      res.end(JSON.stringify({ code: built.outputFiles[0].text }));
    } catch (e) {
      res.statusCode = 400;
      res.end(
        JSON.stringify({
          error: e instanceof Error ? e.message : "Preview compile failed",
        }),
      );
    }
    return;
  }
  if (req.url !== "/") {
    res.statusCode = 404;
    res.end();
    return;
  }
  res.setHeader("Content-Type", "text/html");
  res.end(`<!doctype html><meta charset="utf-8"><title>CKBuilder isolated runtime</title><script>
 let worker;
 addEventListener('message',async event=>{
 if(event.origin!==${JSON.stringify(origin)}||event.source!==parent||event.data?.type!=='run')return;
 const {id,files,input}=event.data;const send=output=>parent.postMessage({type:'result',id,output},${JSON.stringify(origin)});
 if(worker)worker.terminate();
 try{const response=await fetch('/compile',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(files),credentials:'omit'});const compiled=await response.json();if(compiled.error)throw new Error(compiled.error);
 const prefix='const logs=[];console.log=(...v)=>{if(logs.join("").length<32000)logs.push(v.map(x=>typeof x==="string"?x:JSON.stringify(x)).join(" "));};';
 const suffix='\\nonmessage=async e=>{try {const value=await solve(e.data); postMessage(JSON.stringify(value,null,2)+(logs.length?"\\\\n\\\\n"+logs.join("\\\\n"):""));}catch(err){postMessage(String(err));}};';
 const blob=new Blob([prefix,compiled.code,suffix],{type:'text/javascript'}),url=URL.createObjectURL(blob);worker=new Worker(url,{type:'module'});const timer=setTimeout(()=>{worker.terminate();send('Preview stopped after 5 seconds. Check for an infinite loop.');URL.revokeObjectURL(url);},5000);
 worker.onmessage=e=>{clearTimeout(timer);send(String(e.data).slice(0,64000));worker.terminate();URL.revokeObjectURL(url);};worker.onerror=e=>{clearTimeout(timer);send(e.message||'Preview execution failed');worker.terminate();URL.revokeObjectURL(url);};worker.postMessage(input);
 }catch(err){send(String(err));}
 });</script>`);
}).listen(port, "127.0.0.1", () =>
  console.log(`Preview runtime: ${preview}; trusted parent: ${origin}`),
);
