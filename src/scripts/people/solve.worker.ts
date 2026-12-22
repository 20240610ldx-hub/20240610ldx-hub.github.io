/** The solver, off the main thread: a request in, a layout out (scripts/people/solve.ts). */
import { buffers, solve, type Req } from "./solve";

addEventListener("message", (e: MessageEvent<{ id: number; req: Req }>) => {
  const out = solve(e.data.req);
  (postMessage as (m: unknown, t: Transferable[]) => void)({ id: e.data.id, out }, buffers(out));
});
