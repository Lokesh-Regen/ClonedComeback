import { describe, expect, it } from "vitest";
import {
  AI_MANAGER_NAMES,
  aiDeviceForSeat,
  aiManagerNamesInUse,
  canAddAiToSeat,
  ensureAiManagerDisplayNames,
  isAiDevice,
  isLegacyAiManagerLabel,
  pickAiManagerName,
  pickAnotherAiManagerName,
} from "@/lib/aiOpponent";

describe("aiOpponent", () => {
  it("recognises reserved AI device ids", () => {
    expect(isAiDevice(aiDeviceForSeat("guest"))).toBe(true);
    expect(isAiDevice("123e4567-e89b-12d3-a456-426614174000")).toBe(false);
  });

  it("rewrites legacy AI Manager labels to personas", () => {
    expect(isLegacyAiManagerLabel("AI Manager")).toBe(true);
    expect(isLegacyAiManagerLabel("AI Manager 2")).toBe(true);
    const fixed = ensureAiManagerDisplayNames({
      id: "room-1",
      host_device: "h",
      host_name: "You",
      guest_device: aiDeviceForSeat("guest"),
      guest_name: "AI Manager",
      seat2_device: null,
      seat2_name: null,
      seat3_device: null,
      seat3_name: null,
    });
    expect(fixed.guest_name).toMatch(/^AI-/);
    expect(fixed.guest_name).not.toBe("AI Manager");
  });

  it("pickAnother avoids the current name when possible", () => {
    const room = {
      host_device: "h",
      host_name: "Host",
      guest_device: aiDeviceForSeat("guest"),
      guest_name: "AI-Mou",
      seat2_device: null,
      seat2_name: null,
      seat3_device: null,
      seat3_name: null,
    };
    const next = pickAnotherAiManagerName(room, "guest", () => 0);
    expect(next).not.toBe("AI-Mou");
  });

  it("assigns random manager personas without repeating in one room", () => {
    const room = {
      status: "lobby",
      host_device: "h",
      host_name: "Host",
      guest_device: aiDeviceForSeat("guest"),
      guest_name: "AI-Pep",
      seat2_device: null,
      seat2_name: null,
      seat3_device: null,
      seat3_name: null,
      auction_player_count: 4,
    };
    expect(aiManagerNamesInUse(room).has("AI-Pep")).toBe(true);
    const next = pickAiManagerName(room, () => 0.99);
    expect(next).not.toBe("AI-Pep");
    expect(AI_MANAGER_NAMES).toContain(next as (typeof AI_MANAGER_NAMES)[number]);
  });

  it("allows AI on an empty guest seat in the lobby", () => {
    const room = {
      status: "lobby",
      host_device: "h",
      host_name: "Host",
      guest_device: null,
      guest_name: null,
      auction_player_count: 2,
    };
    expect(canAddAiToSeat(room, "guest")).toBe(true);
    expect(canAddAiToSeat({ ...room, guest_device: aiDeviceForSeat("guest") }, "guest")).toBe(
      false,
    );
  });
});