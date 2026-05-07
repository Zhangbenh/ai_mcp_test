import { describe, expect, it } from "vitest";
import { AppService } from "../src/app.service";

describe("AppService", () => {
  it("returns the placeholder health contract", () => {
    const service = new AppService();

    expect(service.getHealth().service).toBe("cloud-control-plane");
  });
});
