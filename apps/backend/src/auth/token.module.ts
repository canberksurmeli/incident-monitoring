import { Module } from "@nestjs/common";
import { JwtModule } from "@nestjs/jwt";
import { APP_CONFIG } from "../config/config.module";
import { AppConfig } from "../config/config.schema";

/**
 * Registers the JWT signer/verifier from config. Exported so both the REST auth
 * layer and the WebSocket gateway verify tokens with the same secret.
 */
@Module({
  imports: [
    JwtModule.registerAsync({
      inject: [APP_CONFIG],
      useFactory: (config: AppConfig) => ({
        secret: config.JWT_SECRET,
        signOptions: { expiresIn: config.JWT_EXPIRES_IN },
      }),
    }),
  ],
  exports: [JwtModule],
})
export class TokenModule {}
