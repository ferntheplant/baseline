// A sample Effect service: the pattern for each package of this repository. It shows a service
// with a layer, a Schema that checks its input, and a typed error. Rename the package to the
// first real module, and replace this file.

import { Context, Effect, Layer, Schema } from "effect";

import { InvalidName } from "./invalid-name.ts";

const decodeName = Schema.decodeEffect(Schema.NonEmptyString);

export class Greeter extends Context.Service<
  Greeter,
  {
    readonly greet: (name: string) => Effect.Effect<string, InvalidName>;
  }
>()("@baseline/example/Greeter") {
  // The greeting starts with `salutation`. A test gives a different one, so the test does not
  // depend on the text of the default.
  static readonly make = (salutation: string): Layer.Layer<Greeter> =>
    Layer.succeed(
      Greeter,
      Greeter.of({
        greet: Effect.fn("Greeter.greet")(function* (name: string) {
          const valid = yield* decodeName(name).pipe(
            Effect.mapError(
              (error) => new InvalidName({ message: error.message })
            )
          );

          return `${salutation}, ${valid}!`;
        }),
      })
    );

  static readonly layer = Greeter.make("Hello");
}
