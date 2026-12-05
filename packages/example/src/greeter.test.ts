import { describe, expect, it } from "@effect/vitest";
import { Effect } from "effect";

import { Greeter } from "./greeter.ts";
import { InvalidName } from "./invalid-name.ts";

describe(Greeter, () => {
  it.effect("greets a name with the default salutation", () =>
    Effect.gen(function* () {
      const greeter = yield* Greeter;

      expect(yield* greeter.greet("Ada")).toBe("Hello, Ada!");
    }).pipe(Effect.provide(Greeter.layer))
  );

  it.effect("greets a name with the salutation of its layer", () =>
    Effect.gen(function* () {
      const greeter = yield* Greeter;

      expect(yield* greeter.greet("Ada")).toBe("Welcome, Ada!");
    }).pipe(Effect.provide(Greeter.make("Welcome")))
  );

  it.effect("fails with InvalidName for an empty name", () =>
    Effect.gen(function* () {
      const greeter = yield* Greeter;
      const error = yield* Effect.flip(greeter.greet(""));

      expect(error).toBeInstanceOf(InvalidName);
    }).pipe(Effect.provide(Greeter.layer))
  );
});
