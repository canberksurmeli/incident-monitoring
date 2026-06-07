import { AuthUser } from "@incident/shared";
import { Inject, Injectable } from "@nestjs/common";
import { PassportStrategy } from "@nestjs/passport";
import { ExtractJwt, Strategy } from "passport-jwt";
import { APP_CONFIG } from "../config/config.module";
import { AppConfig } from "../config/config.schema";
import { JwtPayload, toAuthUser } from "./auth.types";

/** Validates `Authorization: Bearer <token>` and attaches the user to the request. */
@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(@Inject(APP_CONFIG) config: AppConfig) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: config.JWT_SECRET,
    });
  }

  validate(payload: JwtPayload): AuthUser {
    return toAuthUser(payload);
  }
}
