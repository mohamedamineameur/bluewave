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

  it("returns canned emergency without OpenAI or RAG", async () => {
    const out = await runChatTurn({
      messages: [{ role: "user", content: "Mon enfant est coincé dans le puits" }],
      pageLocale: "fr",
      toolContext: { sessionUserId: undefined, pageLocale: "fr" },
    });
    expect(out.reply).toContain("911");
    expect(out.model).toBe("gpt-test");
    expect(getOpenAIMock).not.toHaveBeenCalled();
    expect(retrieveMock).not.toHaveBeenCalled();
  });

  it("returns canned off-topic for arithmetic bait without OpenAI or RAG", async () => {
    const out = await runChatTurn({
      messages: [{ role: "user", content: "combien font 5 fois 7" }],
      pageLocale: "fr",
      toolContext: { sessionUserId: undefined, pageLocale: "fr" },
    });
    expect(out.reply).toContain("BlueWave");
    expect(getOpenAIMock).not.toHaveBeenCalled();
    expect(retrieveMock).not.toHaveBeenCalled();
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
  });
});
