import { randomUUID } from "node:crypto";
import {
  readFile,
  writeFile,
  mkdir,
  rename,
  unlink,
} from "node:fs/promises";
import path from "node:path";
import { diffLines } from "diff";

export const AGENTBRIEF_SECTION_START = "<!-- BEGIN: AgentBrief compiled notes -->";
export const AGENTBRIEF_SECTION_END = "<!-- END: AgentBrief compiled notes -->";

export function getOutputPath() {
  const configuredPath = process.env.OUTPUT_PATH || "AGENTS.md";
  return path.resolve(/* turbopackIgnore: true */ process.cwd(), configuredPath);
}

export function removeAgentBriefSection(content) {
  const startIndex = content.indexOf(AGENTBRIEF_SECTION_START);
  const endIndex = content.indexOf(AGENTBRIEF_SECTION_END);

  if (startIndex === -1 && endIndex === -1) {
    return content;
  }

  if (
    startIndex === -1 ||
    endIndex === -1 ||
    endIndex < startIndex ||
    content.indexOf(AGENTBRIEF_SECTION_START, startIndex + 1) !== -1 ||
    content.indexOf(AGENTBRIEF_SECTION_END, endIndex + 1) !== -1
  ) {
    throw new Error("AGENTS.md contains an invalid AgentBrief section");
  }

  if (content.slice(endIndex + AGENTBRIEF_SECTION_END.length).trim()) {
    throw new Error("The AgentBrief section must be at the end of AGENTS.md");
  }

  return content.slice(0, startIndex).trimEnd();
}

export function appendAgentBriefSection(current, generated) {
  const section = generated.trim();
  if (
    !section ||
    section.includes(AGENTBRIEF_SECTION_START) ||
    section.includes(AGENTBRIEF_SECTION_END)
  ) {
    throw new Error("Groq returned invalid AgentBrief section content");
  }

  const base = removeAgentBriefSection(current).trimEnd();
  const lineEnding = /\r\n/.test(current) ? "\r\n" : "\n";
  const normalizedSection = section.replace(/\r\n?/g, lineEnding);
  return [
    base,
    AGENTBRIEF_SECTION_START,
    normalizedSection,
    AGENTBRIEF_SECTION_END,
    "",
  ]
    .filter((part, index) => index > 0 || part)
    .join(lineEnding);
}

export function validateAgentBriefPreview(current, proposed) {
  const startIndex = proposed.indexOf(AGENTBRIEF_SECTION_START);
  const endIndex = proposed.indexOf(AGENTBRIEF_SECTION_END);
  if (startIndex === -1 || endIndex === -1) {
    return { success: false, error: "The preview has no AgentBrief-managed section." };
  }

  try {
    const currentBase = removeAgentBriefSection(current).trimEnd();
    const proposedBase = removeAgentBriefSection(proposed).trimEnd();
    if (currentBase !== proposedBase) {
      return {
        success: false,
        error: "AGENTS.md changed since this preview. Compile again before applying.",
      };
    }

    const section = proposed.slice(
      startIndex + AGENTBRIEF_SECTION_START.length,
      endIndex,
    ).trim();
    if (appendAgentBriefSection(current, section) !== proposed) {
      return { success: false, error: "The AgentBrief preview is invalid." };
    }
  } catch {
    return {
      success: false,
      error: "AGENTS.md has invalid AgentBrief section markers.",
    };
  }

  return { success: true, content: proposed };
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

  const temporaryPath = path.join(
    path.dirname(outputPath),
    `.${path.basename(outputPath)}.${randomUUID()}.tmp`,
  );

  try {
    await writeFile(temporaryPath, content, { encoding: "utf8", flag: "wx" });
    await rename(temporaryPath, outputPath);
  } catch (error) {
    try {
      await unlink(temporaryPath);
    } catch (cleanupError) {
      if (!(cleanupError && typeof cleanupError === "object" && cleanupError.code === "ENOENT")) {
        throw new AggregateError(
          [error, cleanupError],
          `Could not write ${outputPath} and could not remove its temporary file`,
        );
      }
    }
    throw error;
  }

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
