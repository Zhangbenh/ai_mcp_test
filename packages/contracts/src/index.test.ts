import { describe, expect, it } from "vitest";
import { appHealthSchema } from "./index";

describe("appHealthSchema", () => {
  it("accepts the placeholder cloud health response", () => {
    expect(
      appHealthSchema.parse({
        service: "cloud-control-plane",
        status: "ok",
        version: "0.1.0",
        surfaces: ["projects", "workflow"]
      }).status
    ).toBe("ok");
  });
});
