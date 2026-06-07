import { ChatRole } from "@incident/shared";
import { describe, expect, it } from "vitest";
import { MockProvider } from "../src/ai/providers/mock.provider";

const CONTEXT = [
  "You are an assistant.",
  "",
  "CONTEXT:",
  "Total events: 1250",
  "Open events: 42",
  "Critical events: 8",
  "Services:",
  "- route-service: DOWN, latest severity CRITICAL, 3 open incidents",
].join("\n");

function ask(question: string): Promise<string> {
  return new MockProvider().complete({
    system: CONTEXT,
    messages: [{ role: ChatRole.USER, content: question }],
  });
}

describe("MockProvider", () => {
  it("answers open-events questions from the grounded context", async () => {
    const answer = await ask("How many open events are there?");
    expect(answer).toContain("Open events: 42");
  });

  it("answers critical questions from the context", async () => {
    const answer = await ask("Any critical incidents?");
    expect(answer).toContain("Critical events: 8");
  });

  it("surfaces service health for status questions", async () => {
    const answer = await ask("Which services are down?");
    expect(answer).toContain("route-service");
  });
});
