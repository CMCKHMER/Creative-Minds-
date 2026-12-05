import { afterEach, describe, expect, it, vi } from "vitest";
import { AiClient } from "./client";

// A failed lazy import should produce a response, rather than leave the game
// waiting forever for a worker or fallback engine that cannot start.
vi.mock("./engine", () => { throw new Error("engine chunk unavailable"); });

afterEach(() => vi.unstubAllGlobals());

describe("chess AI failure handling", () => {
  it("resolves with an error when workers and the fallback engine are unavailable", async () => {
    vi.stubGlobal("Worker", undefined);
    const response = await new AiClient().request("move", [], 1);
    expect(response).toMatchObject({ ok: false, error: "engine unavailable" });
  });

  it("falls back when posting to a worker throws", async () => {
    const terminate = vi.fn();
    class BrokenWorker {
      onmessage = null;
      onerror = null;
      onmessageerror = null;
      postMessage() { throw new Error("worker closed"); }
      terminate = terminate;
    }
    vi.stubGlobal("Worker", BrokenWorker);
    const response = await new AiClient().request("move", [], 1);
    expect(response).toMatchObject({ ok: false, error: "engine unavailable" });
    expect(terminate).toHaveBeenCalledOnce();
  });
});
