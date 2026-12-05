import { Schema } from "effect";

// The name that `Greeter.greet` got is not valid: it is empty.
export class InvalidName extends Schema.TaggedError<
  InvalidName,
  { readonly brand: unique symbol }
>()("InvalidName", { message: Schema.String }) {}
