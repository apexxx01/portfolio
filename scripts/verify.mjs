import { spawnSync } from "node:child_process";

const steps = [
  { name: "typecheck", cmd: "pnpm", args: ["run", "typecheck"] },
  { name: "lint", cmd: "pnpm", args: ["run", "lint"] },
  { name: "test", cmd: "pnpm", args: ["run", "test"] },
  { name: "build", cmd: "pnpm", args: ["run", "build"] },
];

for (const step of steps) {
  console.log(`\n==> Running ${step.name}...`);
  const result = spawnSync(step.cmd, step.args, {
    stdio: "inherit",
    shell: process.platform === "win32",
    env: {
      ...process.env,
      SKIP_ENV_VALIDATION: process.env.SKIP_ENV_VALIDATION ?? "1",
      NEXT_DIST_DIR:
        step.name === "build"
          ? process.env.NEXT_DIST_DIR ?? ".next-verify"
          : process.env.NEXT_DIST_DIR,
    },
  });

  if (result.status !== 0) {
    console.error(`\nStep failed: ${step.name}`);
    console.log("BAD");
    process.exit(1);
  }
}

console.log("\nOK");
