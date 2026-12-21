import { describe, expect, it } from "vitest";
import { parseLoudnessMeasurement, verifyOutputLoudness } from "../loudness.js";

describe("parseLoudnessMeasurement", () => {
  it("rejects missing measurements instead of inventing silence metrics", () => {
    expect(() => parseLoudnessMeasurement("FFmpeg failed before loudnorm")).toThrow(
      "did not return a loudness measurement",
    );
  });
  it.each(["input_i", "input_tp", "input_lra", "input_thresh", "target_offset"])(
    "rejects non-finite %s measurements",
    (field) => {
      const values = {
        input_i: "-16",
        input_tp: "-2",
        input_lra: "3",
        input_thresh: "-26",
        target_offset: "0",
      };
      expect(() =>
        parseLoudnessMeasurement(JSON.stringify({ ...values, [field]: "-inf" })),
      ).toThrow(`invalid loudness value for ${field}`);
    },
  );
  it("extracts FFmpeg loudnorm JSON from surrounding log output", () => {
    const output = `noise before\n{
      "input_i" : "-22.40",
      "input_tp" : "-4.12",
      "input_lra" : "5.30",
      "input_thresh" : "-33.00",
      "target_offset" : "0.10"
    }\nnoise after`;

    expect(parseLoudnessMeasurement(output)).toEqual({
      inputI: -22.4,
      inputTp: -4.12,
      inputLra: 5.3,
      inputThreshold: -33,
      targetOffset: 0.1,
    });
  });
});

describe("verifyOutputLoudness", () => {
  const measurement = {
    inputI: -16.2,
    inputTp: -1.5,
    inputLra: 5,
    inputThreshold: -27,
    targetOffset: 0,
  };

  it.each([-18, -16.2, -14])("accepts encoded loudness %s at or within tolerance", (inputI) => {
    expect(() =>
      verifyOutputLoudness({ ...measurement, inputI }, { lufs: -16, truePeak: -1.5 }),
    ).not.toThrow();
  });

  it.each([-18.1, -13.9])("rejects loudness %s outside delivery tolerance", (inputI) => {
    expect(() =>
      verifyOutputLoudness({ ...measurement, inputI }, { lufs: -16, truePeak: -1.5 }),
    ).toThrow("outside");
  });

  it("rejects output above the true-peak ceiling", () => {
    expect(() =>
      verifyOutputLoudness({ ...measurement, inputTp: -1.49 }, { lufs: -16, truePeak: -1.5 }),
    ).toThrow("exceeds");
  });
});
