import { Injectable } from "@nestjs/common";

@Injectable()
export class AppService {
  getHealth() {
    return {
      service: "cloud-control-plane",
      status: "ok",
      version: "0.1.0",
      surfaces: ["projects", "workflow", "companion-gateway"]
    };
  }
}
