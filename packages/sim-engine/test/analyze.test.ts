import { describe, expect, it } from "vitest";
import { analyze, NO_APP, NO_MODEL } from "../src/analyze";
import { design } from "./fixtures";

describe("analyze", () => {
  it("rejects a design where requests never reach a model", () => {
    const a = analyze(design(["c:client", "a:app", "l:llm-large"], ["c>a"]));
    expect([a.valid, a.message]).toEqual([false, NO_MODEL]);
    expect(a.flags.valid).toBe(false);
  });

  it("rejects a design that skips the App server", () => {
    const a = analyze(design(["c:client", "a:app", "l:llm-large"], ["c>l"]));
    expect([a.valid, a.message]).toEqual([false, NO_APP]);
  });

  it("treats a design with no Users node as never reaching a model", () => {
    expect(analyze(design(["a:app", "l:llm-large"], ["a>l"])).message).toBe(NO_MODEL);
  });

  it("ignores edges to nodes that are not on the board", () => {
    const a = analyze(design(["c:client", "a:app", "l:llm-large"], ["c>a", "a>l", "a>ghost"]));
    expect(a.valid).toBe(true);
  });

  it("keeps only nodes between Users and a model on the path", () => {
    const a = analyze(
      design(["c:client", "a:app", "l:llm-large", "k:cache"], ["c>a", "a>l", "a>k"]),
    );
    expect([...a.onPath].sort()).toEqual(["a", "c", "l"]);
    expect(a.flags.cache).toBe(false);
  });

  it("finds a cache, guardrail and load balancer on the path", () => {
    const a = analyze(
      design(
        ["c:client", "b:lb", "a:app", "g:guard", "k:cache", "l:llm-large"],
        ["c>b", "b>a", "a>g", "g>k", "k>l"],
      ),
    );
    expect(a.flags).toMatchObject({ cache: true, guard: true, lb: true, routerActive: false });
    expect(a.model).toBe("large");
  });

  it("activates a router only with direct edges to both sizes", () => {
    const both = analyze(
      design(
        ["c:client", "a:app", "r:router", "s:llm-small", "l:llm-large"],
        ["c>a", "a>r", "r>s", "r>l"],
      ),
    );
    expect([both.flags.routerActive, both.model]).toEqual([true, "mix"]);

    const smallOnly = analyze(
      design(["c:client", "a:app", "r:router", "s:llm-small"], ["c>a", "a>r", "r>s"]),
    );
    expect([smallOnly.flags.routerActive, smallOnly.model]).toEqual([false, "small"]);
  });

  it("uses the large model when both sizes are reached without a router", () => {
    const a = analyze(
      design(["c:client", "a:app", "s:llm-small", "l:llm-large"], ["c>a", "a>s", "a>l"]),
    );
    expect(a.model).toBe("large");
  });

  it("counts retrieval when a vector DB touches an on-path node in either direction", () => {
    const out = analyze(
      design(["c:client", "a:app", "v:vector", "l:llm-large"], ["c>a", "a>v", "a>l"]),
    );
    const into = analyze(
      design(["c:client", "a:app", "v:vector", "l:llm-large"], ["c>a", "v>a", "a>l"]),
    );
    expect([out.flags.rag, out.vectorId, into.flags.rag]).toEqual([true, "v", true]);
  });

  it("does not count a vector DB wired only to Users, or not wired at all", () => {
    const users = analyze(
      design(["c:client", "a:app", "v:vector", "l:llm-large"], ["c>a", "c>v", "a>l"]),
    );
    const loose = analyze(design(["c:client", "a:app", "v:vector", "l:llm-large"], ["c>a", "a>l"]));
    expect([users.flags.rag, users.vectorId, loose.flags.rag]).toEqual([false, undefined, false]);
  });

  it("counts monitoring wired to any on-path node, and not when unwired", () => {
    const wired = analyze(
      design(["c:client", "a:app", "m:mon", "l:llm-large"], ["c>a", "a>l", "a>m"]),
    );
    const loose = analyze(design(["c:client", "a:app", "m:mon", "l:llm-large"], ["c>a", "a>l"]));
    expect([wired.flags.mon, loose.flags.mon]).toEqual([true, false]);
  });
});
