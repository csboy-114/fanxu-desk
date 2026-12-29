import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
process.chdir(fileURLToPath(new URL(".", import.meta.url)));
const deps = path.resolve(process.env.DESK_DEPS || "node_modules");
const require = createRequire(path.resolve(deps, "../package.json"));
const esbuild = process.env.DESK_DEPS
  ? createRequire(require.resolve("vite/package.json"))("esbuild")
  : require("esbuild");
const ts = require("typescript");
const raw = JSON.parse(fs.readFileSync("tsconfig.json", "utf8"));
const cfg = ts.parseJsonConfigFileContent(raw, ts.sys, process.cwd(), {
  baseUrl: deps,
  paths: {
    react: ["@types/react"],
    "react/*": ["@types/react/*"],
    "react-dom/*": ["@types/react-dom/*"],
  },
  typeRoots: [path.join(deps, "@types")],
});
const program = ts.createProgram(cfg.fileNames, cfg.options);
const problems = ts.getPreEmitDiagnostics(program);
if (problems.length)
  throw Error(
    ts.formatDiagnosticsWithColorAndContext(problems, {
      getCurrentDirectory: process.cwd,
      getNewLine: () => "\n",
      getCanonicalFileName: (x) => x,
    }),
  );
fs.mkdirSync("dist", { recursive: true });
const bundle = await esbuild.build({
  entryPoints: ["src/main.tsx"],
  bundle: true,
  format: "iife",
  target: "es2022",
  nodePaths: [deps],
  jsx: "automatic",
  write: false,
  minify: true,
  legalComments: "inline",
  define: { "process.env.NODE_ENV": '"production"' },
});
await esbuild.build({
  entryPoints: ["src/agent.ts"],
  bundle: true,
  platform: "node",
  format: "esm",
  target: "node20",
  outfile: "dist/agent.mjs",
});
const licenses = ["react", "react-dom", "scheduler", "lucide-react"]
  .map(
    (lib) =>
      lib +
      "\n" +
      fs.readFileSync(
        path.join(
          path.dirname(
            createRequire(require.resolve("react-dom/package.json")).resolve(
              lib + "/package.json",
            ),
          ),
          "LICENSE",
        ),
        "utf8",
      ),
  )
  .join("\n\n");
fs.writeFileSync(
  "dist/index.html",
  '<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="referrer" content="no-referrer"><title>帆序 Desk · 跨境售后工作台</title><style>' +
    fs.readFileSync("src/style.css", "utf8") +
    '</style></head><body><div id="root"></div><script>' +
    bundle.outputFiles[0].text.replace(/<\/script/gi, "<\\/script") +
    "</script></body></html>\n<!--\n" +
    licenses.replaceAll("--", "- -") +
    "\n-->",
);
console.log("TypeScript OK · built dist/index.html + dist/agent.mjs");
