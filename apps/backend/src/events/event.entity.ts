import { IncidentStatus, Severity } from "@incident/shared";
import { Column, CreateDateColumn, Entity, Index, PrimaryColumn, UpdateDateColumn } from "typeorm";

/**
 * One mutable row per `eventId` (the incident's natural key). Kafka ingestion
 * upserts it; a status change updates the `status` column in place. Enum columns
 * are stored as `varchar` so the shared enums remain the single source of truth.
 */
@Entity({ name: "events" })
export class EventEntity {
  @PrimaryColumn({ type: "varchar" })
  eventId: string;

  @Index()
  @Column({ type: "varchar" })
  source: string;

  @Index()
  @Column({ type: "varchar" })
  service: string;

  @Index()
  @Column({ type: "varchar" })
  severity: Severity;

  @Index()
  @Column({ type: "varchar" })
  status: IncidentStatus;

  @Column({ type: "text" })
  message: string;

  @Index()
  @Column({ type: "timestamptz" })
  timestamp: Date;

  @CreateDateColumn({ type: "timestamptz" })
  createdAt: Date;

  @UpdateDateColumn({ type: "timestamptz" })
  updatedAt: Date;
}
