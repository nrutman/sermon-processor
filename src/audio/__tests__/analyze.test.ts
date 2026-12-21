import { describe, expect, it } from "vitest";
import { analysisInternals, selectRoomToneInterval } from "../analyze.js";

describe("audio analysis", () => {
  it.each([
    {
      name: "speech overlap",
      interval: { startSeconds: 1, endSeconds: 3, durationSeconds: 2, rmsDb: -60 },
      speech: [{ startSeconds: 1.5, endSeconds: 2 }],
    },
    {
      name: "sample shorter than one second",
      interval: { startSeconds: 1, endSeconds: 1.5, durationSeconds: 0.5, rmsDb: -60 },
      speech: [],
    },
  ])("withholds a room-tone profile for $name", ({ interval, speech }) => {
    expect(
      selectRoomToneInterval(
        {
          noiseFloorDb: -60,
          pauseThresholdDb: -48,
          sampledIntervals: [interval],
          silenceIntervals: [interval],
          silenceThresholdDb: -54,
          usedFallback: false,
        },
        speech,
      ),
    ).toBeUndefined();
  });
  it("pairs silence events and closes a trailing interval", () => {
    const output = [
      "silence_start: 1.25",
      "silence_end: 2.75 | silence_duration: 1.5",
      "silence_start: 8",
    ].join("\n");

    expect(analysisInternals.parseSilences(output, 10)).toEqual([
      { startSeconds: 1.25, endSeconds: 2.75, durationSeconds: 1.5 },
      { startSeconds: 8, endSeconds: 10, durationSeconds: 2 },
    ]);
  });

  it("calculates the median for odd and even samples", () => {
    expect(analysisInternals.median([-50, -60, -40])).toBe(-50);
    expect(analysisInternals.median([-60, -50, -40, -30])).toBe(-45);
  });

  it("parses finite frame RMS values while excluding digital silence", () => {
    const output = [
      "lavfi.astats.Overall.RMS_level=-inf",
      "lavfi.astats.Overall.RMS_level=-48.5",
      "lavfi.astats.Overall.RMS_level=-22",
      "lavfi.astats.Overall.RMS_level=-100",
    ].join("\n");
    expect(analysisInternals.parseFrameRms(output)).toEqual([-48.5, -22]);
  });

  it("selects the longest sampled interval without detected speech", () => {
    const short = { startSeconds: 1, endSeconds: 2.5, durationSeconds: 1.5, rmsDb: -60 };
    const longest = { startSeconds: 10, endSeconds: 15, durationSeconds: 5, rmsDb: -62 };
    expect(
      selectRoomToneInterval(
        {
          noiseFloorDb: -62,
          pauseThresholdDb: -50,
          sampledIntervals: [short, longest],
          silenceIntervals: [short, longest],
          silenceThresholdDb: -55,
          usedFallback: false,
        },
        [{ startSeconds: 1.5, endSeconds: 2 }],
      ),
    ).toEqual({ startSeconds: 11, endSeconds: 14, durationSeconds: 3, rmsDb: -62 });
  });
});
