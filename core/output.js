import { readFile, writeFile, mkdir } from "node:fs/promises";
import path from "node:path";
import { diffLines } from "diff";

export function getOutputPath() {
  const configuredPath = process.env.OUTPUT_PATH || "AGENTS.md";
  return path.resolve(/* turbopackIgnore: true */ process.cwd(), configuredPath);
}

export async function readCompiledOutput() {
  try {
    return await readFile(getOutputPath(), "utf8");
  } catch (error) {
    if (error && typeof error === "object" && error.code === "ENOENT") {
      return "";
    }
    throw error;
  }
}

export async function writeCompiledOutput(content) {
  const outputPath = getOutputPath();
  await mkdir(path.dirname(outputPath), { recursive: true });
  await writeFile(outputPath, content, "utf8");
  return outputPath;
}

export function createTextDiff(current, proposed) {
  return diffLines(current, proposed)
    .map((part) => {
      const prefix = part.added ? "+" : part.removed ? "-" : " ";
      return part.value
        .replace(/\n$/, "")
        .split("\n")
        .map((line) => `${prefix}${line}`)
        .join("\n");
    })
    .filter(Boolean)
    .join("\n");
}
