// Turns the output of `mise run --output prefix --continue-on-error ci` into what an agent needs:
// one line when the gate passes, and the trimmed output of each failed task when it fails. The
// parsing is pure, so the tests read captured output. `main.ts` runs the commands.
//
// `--output prefix` puts the name of the task before each line of its output:
// `[//packages/example:lint] src/index.ts:2:1: error …`. Tasks run in parallel, so the lines of
// two tasks mix. The prefix sorts each line back to its task.
//
// At the end, mise prints a summary with one line for each failed task:
//
//   ERROR 2 task(s) failed:
//   [//packages/example:lint] exited with status 1
//   [//:check] exited with status 1

import { Effect, Option } from "effect";

import type { RunResult } from "./run.ts";

const MAX_LINES = 80;
const FALLBACK_LINES = 40;

// A task of a monorepo always has a name that starts with `//`.
const PREFIXED = /^\[(?<task>\/\/[^\]\s]*)\] ?(?<text>.*)$/u;
const SUMMARY = /^ERROR \d+ task\(s\) failed:$/u;
const EXITED = /^exited with status (?<status>\d+)$/u;

// The lines that mise adds to the output of a failed task. The summary already says the same.
const MISE_STATUS = /^(?:exited with status \d+|ERROR task failed)$/u;

// hk shows the progress of each step, and then repeats the output of each failed step after
// `<step> stderr:`. The progress lines add nothing to the repeat: `✔ typos`, `❯ gitleaks`,
// `⚠ typos – aborted`, and an indented `  oxfmt – 85 files – …`.
const HK_PROGRESS = /^(?:[✔✗❯⚠] | {2}\S+ [–-] |\s+files - )/u;

interface Failure {
  readonly task: string;
  readonly status: number;
}

// Saves the full gate output and gives its path, for an omission marker to name. It runs only
// when the report omits lines, so a short failure leaves no file, and at most once per report.
type SaveFullOutput<R> = Effect.Effect<Option.Option<string>, never, R>;

const omitted = <R>(
  count: number,
  save: SaveFullOutput<R>
): Effect.Effect<string, never, R> =>
  Effect.map(
    save,
    Option.match({
      onNone: () => `… ${count} lines omitted …`,
      onSome: (file) => `… ${count} lines omitted; full output: ${file} …`,
    })
  );

const meaningful = (lines: readonly string[]): string[] =>
  lines.filter((line) => line.trim() !== "");

// Keeps the head, where a linter reports, and the tail, where a test runner gives its summary.
export const trim = <R = never>(
  lines: readonly string[],
  {
    max = MAX_LINES,
    save = Effect.succeedNone,
  }: { max?: number; save?: SaveFullOutput<R> } = {}
): Effect.Effect<string[], never, R> => {
  const kept = meaningful(lines);

  if (kept.length <= max) {
    return Effect.succeed(kept);
  }

  const head = Math.floor(max * 0.7);

  return Effect.map(omitted(kept.length - max, save), (marker) => [
    ...kept.slice(0, head),
    marker,
    ...kept.slice(head - max),
  ]);
};

// The output of each task, in order, without the status lines of mise.
const outputsOf = (lines: readonly string[]): Map<string, string[]> => {
  const outputs = new Map<string, string[]>();

  for (const line of lines) {
    const match = PREFIXED.exec(line)?.groups;

    if (
      match?.task !== undefined &&
      match.text !== undefined &&
      !MISE_STATUS.test(match.text)
    ) {
      const output = outputs.get(match.task) ?? [];
      output.push(match.text);
      outputs.set(match.task, output);
    }
  }

  return outputs;
};

const failuresOf = (lines: readonly string[]): Failure[] =>
  lines.flatMap((line) => {
    const match = PREFIXED.exec(line)?.groups;
    const status = EXITED.exec(match?.text ?? "")?.groups?.status;

    return match?.task === undefined || status === undefined
      ? []
      : [{ status: Number(status), task: match.task }];
  });

// Only a task whose first command runs hk gets the filter, so an indented line of a different
// tool, such as a test runner, stays.
const withoutHkProgress = (output: readonly string[]): string[] =>
  (output[0] ?? "").startsWith("$ hk ")
    ? output.filter((line) => !HK_PROGRESS.test(line))
    : [...output];

export const condense = <R = never>(
  gate: RunResult,
  saveFullOutput: SaveFullOutput<R> = Effect.succeedNone
): Effect.Effect<string, never, R> =>
  Effect.gen(function* () {
    if (gate.status === 0) {
      return "verify: ok";
    }

    const save = yield* Effect.cached(saveFullOutput);
    const lines = gate.output.split("\n");
    const summary = lines.findIndex((line) => SUMMARY.test(line));

    const failures = summary === -1 ? [] : failuresOf(lines.slice(summary + 1));

    const outputs = outputsOf(summary === -1 ? lines : lines.slice(0, summary));

    if (
      failures.length === 0 ||
      failures.some(({ task }) => !outputs.has(task))
    ) {
      // mise failed before a task ran, such as for an error in a config file, or the output
      // format of mise changed. The end of the raw output is then the best explanation.
      const raw = meaningful(lines);

      const marker =
        raw.length > FALLBACK_LINES
          ? [yield* omitted(raw.length - FALLBACK_LINES, save)]
          : [];

      return [
        `verify: failed (exit ${gate.status})`,
        ...marker,
        ...raw.slice(-FALLBACK_LINES),
      ].join("\n");
    }

    const blocks = yield* Effect.forEach(failures, ({ status, task }) =>
      Effect.map(
        trim(withoutHkProgress(outputs.get(task) ?? []), { save }),
        (output) => [`verify: failed: ${task} (exit ${status})`, ...output]
      )
    );

    return blocks.flat().join("\n");
  });
