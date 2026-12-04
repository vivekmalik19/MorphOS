/* eslint-disable @typescript-eslint/no-require-imports */
const fs = require("node:fs");
const Module = require("node:module");
const path = require("node:path");
const ts = require("typescript");

const projectRoot = process.cwd();

const mockController = {
  calls: [],
  onGetModel: async () => ({ supportedActions: ["generateContent"] }),
  onGenerateContent: async () => ({ text: "{}" }),
};

globalThis.__MORPHOS_TEST_GENAI__ = mockController;

const origResolveFilename = Module._resolveFilename;
Module._resolveFilename = function (request, parent, ...rest) {
  if (request === "@google/genai") {
    return "@google/genai";
  }
  if (request.startsWith("@/")) {
    const candidate = path.resolve(projectRoot, request.slice(2));
    if (fs.existsSync(candidate + ".ts")) return candidate + ".ts";
    if (fs.existsSync(candidate + ".tsx")) return candidate + ".tsx";
    return candidate;
  }
  return origResolveFilename.call(this, request, parent, ...rest);
};

require.cache["@google/genai"] = {
  id: "@google/genai",
  filename: "@google/genai",
  loaded: true,
  exports: {
    Type: {
      OBJECT: "OBJECT",
      STRING: "STRING",
      ARRAY: "ARRAY",
      BOOLEAN: "BOOLEAN",
      INTEGER: "INTEGER",
    },
    GoogleGenAI: class {
      constructor() {
        this.models = {
          get: async (params) => mockController.onGetModel(params.model),
          generateContent: async (params) => {
            mockController.calls.push({
              model: params.model,
              config: params.config,
            });
            return mockController.onGenerateContent({
              model: params.model,
              config: params.config,
            });
          },
        };
      }
    },
  },
};

require.extensions[".ts"] = function (mod, filename) {
  const source = fs.readFileSync(filename, "utf8");
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2020,
      esModuleInterop: true,
      moduleResolution: ts.ModuleResolutionKind.Node10,
    },
    fileName: filename,
  });
  return mod._compile(outputText, filename);
};

require("./gemini-intent.test.ts");
require("./workspace-storage.test.ts");
