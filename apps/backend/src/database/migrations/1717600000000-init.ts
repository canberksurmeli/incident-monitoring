import { MigrationInterface, QueryRunner } from "typeorm";

/** Initial schema: events + users tables with the filter/order indexes. */
export class Init1717600000000 implements MigrationInterface {
  name = "Init1717600000000";

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "events" (
        "eventId" varchar PRIMARY KEY,
        "source" varchar NOT NULL,
        "service" varchar NOT NULL,
        "severity" varchar NOT NULL,
        "status" varchar NOT NULL,
        "message" text NOT NULL,
        "timestamp" timestamptz NOT NULL,
        "createdAt" timestamptz NOT NULL DEFAULT now(),
        "updatedAt" timestamptz NOT NULL DEFAULT now()
      )
    `);
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "idx_events_source" ON "events" ("source")`,
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "idx_events_service" ON "events" ("service")`,
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "idx_events_severity" ON "events" ("severity")`,
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "idx_events_status" ON "events" ("status")`,
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "idx_events_timestamp" ON "events" ("timestamp")`,
    );

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "users" (
        "username" varchar PRIMARY KEY,
        "passwordHash" varchar NOT NULL,
        "role" varchar NOT NULL,
        "createdAt" timestamptz NOT NULL DEFAULT now()
      )
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS "users"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "events"`);
  }
}
