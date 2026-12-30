export type JsonPrimitive = string | number | boolean | null;

export type JsonValue = JsonPrimitive | JsonObject | readonly JsonValue[];

export interface JsonObject {
  readonly [key: string]: JsonValue;
}

export function isJsonValue(value: unknown): value is JsonValue {
  const ancestors = new Set<object>();

  function visit(input: unknown): boolean {
    if (input === null) {
      return true;
    }

    if (typeof input === 'string' || typeof input === 'boolean') {
      return true;
    }

    if (typeof input === 'number') {
      return Number.isFinite(input);
    }

    if (typeof input !== 'object') {
      return false;
    }

    if (ancestors.has(input)) {
      return false;
    }

    ancestors.add(input);

    try {
      if (Array.isArray(input)) {
        for (let index = 0; index < input.length; index += 1) {
          if (!Object.hasOwn(input, index) || !visit(input[index])) {
            return false;
          }
        }

        return true;
      }

      const prototype: unknown = Object.getPrototypeOf(input);

      if (prototype !== Object.prototype && prototype !== null) {
        return false;
      }

      if (Object.getOwnPropertySymbols(input).length > 0) {
        return false;
      }

      for (const value of Object.values(input)) {
        if (!visit(value)) {
          return false;
        }
      }

      return true;
    } finally {
      ancestors.delete(input);
    }
  }

  return visit(value);
}

export function isJsonObject(value: unknown): value is JsonObject {
  return (
    value !== null &&
    typeof value === 'object' &&
    !Array.isArray(value) &&
    isJsonValue(value)
  );
}
