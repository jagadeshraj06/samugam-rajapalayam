export type ActionResult<T = undefined> =
  | { ok: true; data?: T }
  | { ok: false; error: string };

export function ok(): ActionResult;
export function ok<T>(data: T): ActionResult<T>;
export function ok<T>(data?: T): ActionResult<T> {
  return data === undefined
    ? ({ ok: true } as ActionResult)
    : { ok: true, data };
}

export function fail(error: string): ActionResult<never> {
  return { ok: false, error };
}
