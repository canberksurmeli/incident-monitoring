import { join } from "node:path";
import { DataSource, DataSourceOptions } from "typeorm";
import { UserEntity } from "../auth/user.entity";
import { ConfigSchema } from "../config/config.schema";
import { EventEntity } from "../events/event.entity";

/**
 * Builds TypeORM options from validated config. Used both by the Nest app
 * (via `TypeOrmModule.forRootAsync`) and by the TypeORM CLI for migrations.
 * Migrations are explicit (no `synchronize`) for a reproducible schema.
 */
export function buildDataSourceOptions(env: NodeJS.ProcessEnv): DataSourceOptions {
  const config = ConfigSchema.parse(env);
  return {
    type: "postgres",
    host: config.POSTGRES_HOST,
    port: config.POSTGRES_PORT,
    username: config.POSTGRES_USER,
    password: config.POSTGRES_PASSWORD,
    database: config.POSTGRES_DB,
    entities: [EventEntity, UserEntity],
    migrations: [join(__dirname, "migrations", "*.{ts,js}")],
    synchronize: false,
    migrationsRun: true,
    logging: false,
  };
}

/** Default DataSource instance for the TypeORM CLI (`migration:*`). */
const dataSource = new DataSource(buildDataSourceOptions(process.env));
export default dataSource;
