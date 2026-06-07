import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { buildDataSourceOptions } from "./data-source";

/**
 * Wires TypeORM with connection retry so a briefly-unavailable Postgres on cold
 * start does not crash the backend (Compose may start it in parallel).
 */
@Module({
  imports: [
    TypeOrmModule.forRootAsync({
      useFactory: () => ({
        ...buildDataSourceOptions(process.env),
        retryAttempts: 20,
        retryDelay: 3000,
        autoLoadEntities: false,
      }),
    }),
  ],
})
export class DatabaseModule {}
