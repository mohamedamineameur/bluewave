import { describe, expect, it } from "vitest";

import {
  cannedEmergencyReply,
  cannedOffTopicReply,
  looksLikeArithmeticTriviaBait,
  looksLikeLifeThreatOrMedicalEmergency,
} from "./chatPolicyGuards";

describe("looksLikeLifeThreatOrMedicalEmergency", () => {
  it("detects well entrapment in English", () => {
    expect(looksLikeLifeThreatOrMedicalEmergency("My kid is stuck in the well, help")).toBe(true);
  });

  it("detects well entrapment in French", () => {
    expect(looksLikeLifeThreatOrMedicalEmergency("Mon enfant est coincé dans le puits")).toBe(true);
  });

  it("detects cardiac crisis wording in French", () => {
    expect(looksLikeLifeThreatOrMedicalEmergency("crise cardiaque j'ai mal")).toBe(true);
  });

  it("does not flag routine pool urgency", () => {
    expect(looksLikeLifeThreatOrMedicalEmergency("J'ai besoin d'une réparation de piscine urgente demain")).toBe(
      false,
    );
  });

  it("does not flag generic service question", () => {
    expect(looksLikeLifeThreatOrMedicalEmergency("Quels sont vos tarifs pour l'ouverture?")).toBe(false);
  });
});

describe("looksLikeArithmeticTriviaBait", () => {
  it("detects combien font pattern", () => {
    expect(looksLikeArithmeticTriviaBait("combien font 5 fois 7")).toBe(true);
  });

  it("detects small digit multiplication with x", () => {
    expect(looksLikeArithmeticTriviaBait("mon chien demande 5 x 7 pour la piscine")).toBe(true);
  });

  it("detects how much is pattern", () => {
    expect(looksLikeArithmeticTriviaBait("how much is 12 times 3")).toBe(true);
  });

  it("allows typical pool dimensions", () => {
    expect(looksLikeArithmeticTriviaBait("above ground pool 12 x 24 feet liner")).toBe(false);
  });

  it("allows 16 x 32 pool size mention", () => {
    expect(looksLikeArithmeticTriviaBait("liner pour piscine 16 x 32")).toBe(false);
  });

  it("does not flag service description without math", () => {
    expect(looksLikeArithmeticTriviaBait("réparation skimmer piscine creusée")).toBe(false);
  });
});

describe("canned replies", () => {
  it("returns FR and EN emergency strings", () => {
    expect(cannedEmergencyReply("fr")).toContain("911");
    expect(cannedEmergencyReply("en")).toContain("911");
  });

  it("returns FR and EN off-topic strings", () => {
    expect(cannedOffTopicReply("fr")).toContain("BlueWave");
    expect(cannedOffTopicReply("en")).toContain("BlueWave");
  });
});
