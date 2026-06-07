import { ChatRole } from "@incident/shared";
import { AiCompletionInput, AiProvider } from "./ai-provider.interface";

/**
 * Keyless, rule-based fallback. It answers from the grounded CONTEXT block that
 * the AI service injects into `system` (a format we control), so the assistant
 * works in `docker compose up` with no external dependency.
 */
export class MockProvider implements AiProvider {
  complete(input: AiCompletionInput): Promise<string> {
    const context = extractContext(input.system);
    const question = lastUserMessage(input.messages).toLowerCase();
    return Promise.resolve(answer(question, context));
  }
}

function lastUserMessage(messages: AiCompletionInput["messages"]): string {
  for (let i = messages.length - 1; i >= 0; i -= 1) {
    if (messages[i].role === ChatRole.USER) {
      return messages[i].content;
    }
  }
  return "";
}

function extractContext(system: string): string {
  const marker = "CONTEXT:";
  const index = system.indexOf(marker);
  return index >= 0 ? system.slice(index + marker.length).trim() : system;
}

function linesMatching(context: string, predicate: (line: string) => boolean): string[] {
  return context
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line.length > 0 && predicate(line));
}

function answer(question: string, context: string): string {
  const intro = "Based on the current incident data:";

  if (/(critical)/.test(question)) {
    const facts = linesMatching(context, (l) => /critical/i.test(l));
    return facts.length ? `${intro}\n${facts.join("\n")}` : "No critical events right now.";
  }
  if (/(open|unresolved)/.test(question)) {
    const facts = linesMatching(context, (l) => /open/i.test(l));
    return facts.length ? `${intro}\n${facts.join("\n")}` : "There are no open events.";
  }
  if (/(down|degraded|health|status|service)/.test(question)) {
    const facts = linesMatching(context, (l) => l.startsWith("-") || /service/i.test(l));
    return facts.length ? `${intro}\n${facts.join("\n")}` : "No services have reported events yet.";
  }
  if (/(how many|total|count|number)/.test(question)) {
    const facts = linesMatching(context, (l) => /(total|open|critical) events/i.test(l));
    return facts.length ? `${intro}\n${facts.join("\n")}` : context;
  }

  // Default: a grounded overview.
  return `${intro}\n${context}`;
}
