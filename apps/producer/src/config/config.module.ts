import { Global, Module } from "@nestjs/common";
import { AppConfig, ConfigSchema } from "./config.schema";

/** DI token used to inject the validated, typed configuration. */
export const APP_CONFIG = Symbol("APP_CONFIG");

@Global()
@Module({
  providers: [
    {
      provide: APP_CONFIG,
      useFactory: (): AppConfig => ConfigSchema.parse(process.env),
    },
  ],
  exports: [APP_CONFIG],
})
export class ConfigModule {}
