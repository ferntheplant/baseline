// `mise run verify:agent`: the gate of `mise run ci`, with output for the context window of an
// agent. It prints `verify: ok`, or only the output of each task that failed (`condense.ts`).
// It runs the real `ci` task and does not copy its list of checks, so `mise.toml` stays the one
// place that says what the gate runs.

import { NodeRuntime, NodeServices } from "@effect/platform-node";
import { Console, Data, Effect, Runtime } from "effect";

import { condense } from "./condense.ts";
import { saveFullOutput } from "./full-output.ts";
import { run } from "./run.ts";

// The gate failed and the condensed report is printed. `runMain` exits with the status of the
// gate, and skips its error log: the report already says what failed.
class GateFailed extends Data.TaggedError("GateFailed")<{
  readonly status: number;
}> {
  readonly [Runtime.errorExitCode] = this.status;
  readonly [Runtime.errorReported] = false;
}

const main = Effect.gen(function* () {
  // Formats the files first, so that an agent does not spend a turn on a format error. The exit
  // status of `hk fix` does not matter: the `check` task of `ci` reports each problem that the
  // fix leaves.
  yield* run("hk", ["fix", "--all"]);

  // `--continue-on-error` runs each task after a failure, so one report has each failure.
  const gate = yield* run("mise", [
    "run",
    "--output",
    "prefix",
    "--continue-on-error",
    "--no-timings",
    "ci",
  ]);

  yield* Console.log(
    yield* condense(
      gate,
      saveFullOutput(process.cwd(), gate.output, process.pid)
    )
  );

  if (gate.status === 0) {
    return yield* Effect.void;
  }

  return yield* new GateFailed({ status: gate.status });
});

NodeRuntime.runMain(main.pipe(Effect.provide(NodeServices.layer)));
