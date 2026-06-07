import { Role } from "@incident/shared";
import { Column, CreateDateColumn, Entity, PrimaryColumn } from "typeorm";

/** Seeded application user (no self-registration). Password is bcrypt-hashed. */
@Entity({ name: "users" })
export class UserEntity {
  @PrimaryColumn({ type: "varchar" })
  username: string;

  @Column({ type: "varchar" })
  passwordHash: string;

  @Column({ type: "varchar" })
  role: Role;

  @CreateDateColumn({ type: "timestamptz" })
  createdAt: Date;
}
