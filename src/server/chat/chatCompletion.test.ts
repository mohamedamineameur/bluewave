import { describe, expect, it, vi, beforeEach } from "vitest";

const { createMock, getOpenAIMock, retrieveMock } = vi.hoisted(() => {
  const createMock = vi.fn();
  const getOpenAIMock = vi.fn(() => ({
    chat: {
      completions: {
        create: createMock,
      },
    },
  }));
  const retrieveMock = vi.fn();
  return { createMock, getOpenAIMock, retrieveMock };
});

vi.mock("./openaiClient", () => ({
  getOpenAI: getOpenAIMock,
  chatCompletionModel: () => "gpt-test",
}));

vi.mock("./ragRetrieval", async (importOriginal) => {
  const actual = await importOriginal<typeof import("./ragRetrieval")>();
  return {
    ...actual,
    retrieveKnowledgeChunks: retrieveMock,
  };
});

import { runChatTurn } from "./chatCompletion";

describe("runChatTurn policy short-circuits", () => {
  beforeEach(() => {
    createMock.mockReset();
    getOpenAIMock.mockClear();
    retrieveMock.mockReset();
  });

  it("calls OpenAI after policy passes", async () => {
    retrieveMock.mockResolvedValueOnce({
      chunks: [
        {
          chunkKey: "k1",
          sourceType: "test",
          sourceId: "id1",
          locale: "fr",
          text: "BlueWave offre des services piscine.",
          distance: 0.2,
        },
      ],
      contextInsufficient: false,
    });
    createMock.mockResolvedValueOnce({
      choices: [{ message: { role: "assistant", content: "Bonjour, comment puis-je vous aider?" } }],
    });

    const out = await runChatTurn({
      messages: [{ role: "user", content: "Bonjour, ouverture de piscine disponible?" }],
      pageLocale: "fr",
      toolContext: { sessionUserId: undefined, pageLocale: "fr" },
    });

    expect(getOpenAIMock).toHaveBeenCalledTimes(1);
    expect(retrieveMock).toHaveBeenCalled();
    expect(out.reply).toContain("Bonjour");
    const call = createMock.mock.calls[0]?.[0];
    expect(call.messages?.[0]?.role).toBe("system");
    expect(String(call.messages?.[0]?.content)).toContain(
      "You MUST respond in the same language as the user's last message",
    );
  });

  it("builds a multilingual system prompt (not locked to FR/EN)", async () => {
    retrieveMock.mockResolvedValueOnce({
      chunks: [
        {
          chunkKey: "k1",
          sourceType: "test",
          sourceId: "id1",
          locale: "en",
          text: "BlueWave provides pool services.",
          distance: 0.2,
        },
      ],
      contextInsufficient: false,
    });
    createMock.mockResolvedValueOnce({
      choices: [{ message: { role: "assistant", content: "Hi! How can I help?" } }],
    });

    await runChatTurn({
      messages: [{ role: "user", content: "Hi, do you do pool opening?" }],
      pageLocale: "fr",
      toolContext: { sessionUserId: undefined, pageLocale: "fr" },
    });

    const call = createMock.mock.calls[0]?.[0];
    const system = String(call.messages?.[0]?.content ?? "");
    expect(system).toContain("You are the BlueWave assistant");
    expect(system).toContain("You MUST respond in the same language as the user's last message");
    expect(system).not.toContain("Réponds uniquement en français.");
    expect(system).not.toContain("Respond only in English.");
  });
});
