import { describe, expect, it } from "vitest";
import {
  aiDeviceForSeat,
  canAddAiToSeat,
  isAiDevice,
} from "@/lib/aiOpponent";

describe("aiOpponent", () => {
  it("recognises reserved AI device ids", () => {
    expect(isAiDevice(aiDeviceForSeat("guest"))).toBe(true);
    expect(isAiDevice("123e4567-e89b-12d3-a456-426614174000")).toBe(false);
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