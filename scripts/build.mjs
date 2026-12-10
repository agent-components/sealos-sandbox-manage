import { spawn } from "node:child_process";
import { access, cp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const output = resolve(root, "dist");

function run(args, { cwd = root, env = {} } = {}) {
  return new Promise((ok, fail) => {
    const child = spawn("pnpm", args, {
      cwd,
      stdio: "inherit",
      env: { ...process.env, ...env },
    });
    child.on("error", fail);
    child.on("exit", (code) => {
      if (code === 0) ok();
      else fail(new Error(`pnpm ${args.join(" ")} 退出码 ${code}`));
    });
  });
}

async function exists(path) {
  try {
    await access(path);
    return true;
  } catch {
    return false;
  }
}

console.log("构建 Prisma、服务端和前端");
await run(["--filter", "@sealos-sandbox-manage/prisma", "build"]);
await run(["--filter", "server", "build"]);
await run(["--filter", "web", "build"], { env: { VITE_TRPC_URL: "/trpc" } });

console.log("组装 dist（仅产物与 lockfile；生产依赖在镜像内安装）");
await rm(output, { recursive: true, force: true });
await mkdir(output, { recursive: true });

await cp(resolve(root, "apps/server/dist"), resolve(output, "server"), {
  recursive: true,
});
await cp(resolve(root, "apps/web/dist"), resolve(output, "public"), {
  recursive: true,
});

const prismaOut = resolve(output, "packages/prisma");
await mkdir(prismaOut, { recursive: true });
await cp(resolve(root, "packages/prisma/dist"), resolve(prismaOut, "dist"), {
  recursive: true,
});
await cp(
  resolve(root, "packages/prisma/schema.prisma"),
  resolve(prismaOut, "schema.prisma")
);
await cp(
  resolve(root, "packages/prisma/prisma.config.ts"),
  resolve(prismaOut, "prisma.config.ts")
);
await writeFile(
  resolve(prismaOut, "package.json"),
  `${JSON.stringify(
    {
      name: "@sealos-sandbox-manage/prisma",
      version: "0.0.1",
      private: true,
      type: "module",
      exports: {
        ".": {
          types: "./dist/client.d.ts",
          default: "./dist/client.js",
        },
      },
      dependencies: {
        "@prisma/client": "7.10.1",
        dotenv: "^18.0.10",
        prisma: "7.10.1",
      },
    },
    null,
    2
  )}\n`
);

const serverPackage = JSON.parse(
  await readFile(resolve(root, "apps/server/package.json"), "utf8")
);
const dependencies = {
  ...serverPackage.dependencies,
  "@sealos-sandbox-manage/prisma": "file:packages/prisma",
  // entrypoint 需要 prisma CLI；放在根依赖以保证 node_modules/.bin/prisma 可用
  prisma: "7.10.1",
};

await writeFile(
  resolve(output, "package.json"),
  `${JSON.stringify(
    {
      name: "sealos-sandbox-manage",
      version: serverPackage.version,
      private: true,
      packageManager: "pnpm@10.13.1",
      scripts: { start: "node server/main.js" },
      dependencies,
      pnpm: {
        onlyBuiltDependencies: ["prisma", "@prisma/engines", "esbuild"],
      },
    },
    null,
    2
  )}\n`
);

await rm(resolve(output, "server/tsconfig.build.tsbuildinfo"), { force: true });

if (!(await exists(resolve(output, "server/main.js")))) {
  throw new Error("dist/server/main.js 不存在");
}
if (!(await exists(resolve(output, "public/index.html")))) {
  throw new Error("dist/public/index.html 不存在");
}
if (!(await exists(resolve(output, "packages/prisma/dist/client.js")))) {
  throw new Error("dist/packages/prisma/dist/client.js 不存在");
}

const envFile = resolve(root, "apps/server/.env");
if (await exists(envFile)) {
  await cp(envFile, resolve(output, ".env"));
}

console.log("生成 dist/pnpm-lock.yaml（不安装 node_modules，镜像内再装）");
await run(["install", "--lockfile-only", "--ignore-workspace"], {
  cwd: output,
  env: { CI: "true" },
});

if (!(await exists(resolve(output, "pnpm-lock.yaml")))) {
  throw new Error("dist/pnpm-lock.yaml 不存在");
}
if (await exists(resolve(output, "node_modules"))) {
  throw new Error("dist/node_modules 不应在构建时生成");
}

console.log("已生成 dist");
