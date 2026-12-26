import { Injectable } from "@nestjs/common";
import { JwtAuthGuard } from "./jwt-auth.guard";

@Injectable()
export class OptionalJwtGuard extends JwtAuthGuard {
  async canActivate(context: Parameters<JwtAuthGuard["canActivate"]>[0]) {
    try { return await super.canActivate(context); } catch { return true; }
  }
}
