const path = require("node:path");
const os = require("node:os");
const { spawnSync } = require("node:child_process");

const projectRoot = path.resolve(__dirname, "..");
const simulationDir = path.join(projectRoot, "wokwi-simulation-local");
const candidates = [
  path.join(
    os.homedir(),
    ".platformio",
    "penv",
    process.platform === "win32" ? "Scripts/platformio.exe" : "bin/platformio"
  ),
  "platformio",
  "pio",
];

const executable = candidates.find(
  (candidate) => spawnSync(candidate, ["--version"], { stdio: "ignore" }).status === 0
);

if (!executable) {
  console.error("PlatformIO was not found. Install or open the PlatformIO VS Code extension, then retry.");
  process.exit(1);
}

const result = spawnSync(executable, ["run", "--project-dir", simulationDir], {
  cwd: projectRoot,
  stdio: "inherit",
});

if (result.status !== 0) {
  console.error("Wokwi firmware build failed. Fix the error before starting the simulator.");
  process.exit(result.status ?? 1);
}

console.log("Firmware rebuilt. Stop and restart Wokwi to load the new firmware.");
