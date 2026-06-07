import { AuthUser, LoginBody, LoginResponse, Role } from "@incident/shared";
import {
  Inject,
  Injectable,
  Logger,
  OnApplicationBootstrap,
  UnauthorizedException,
} from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import { InjectRepository } from "@nestjs/typeorm";
import * as bcrypt from "bcryptjs";
import { Repository } from "typeorm";
import { APP_CONFIG } from "../config/config.module";
import { AppConfig } from "../config/config.schema";
import { JwtPayload } from "./auth.types";
import { UserEntity } from "./user.entity";

const BCRYPT_ROUNDS = 10;

/** Seeds demo users on boot and verifies credentials / issues JWTs. */
@Injectable()
export class AuthService implements OnApplicationBootstrap {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    @Inject(APP_CONFIG) private readonly config: AppConfig,
    @InjectRepository(UserEntity) private readonly users: Repository<UserEntity>,
    private readonly jwt: JwtService,
  ) {}

  async onApplicationBootstrap(): Promise<void> {
    try {
      await this.seedUsers();
    } catch (error) {
      this.logger.warn(`User seeding skipped: ${(error as Error).message}`);
    }
  }

  private async seedUsers(): Promise<void> {
    await this.ensureUser(this.config.ADMIN_USERNAME, this.config.ADMIN_PASSWORD, Role.ADMIN);
    await this.ensureUser(this.config.VIEWER_USERNAME, this.config.VIEWER_PASSWORD, Role.VIEWER);
  }

  private async ensureUser(username: string, password: string, role: Role): Promise<void> {
    const existing = await this.users.findOne({ where: { username } });
    if (existing) {
      return;
    }
    const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
    await this.users.save(this.users.create({ username, passwordHash, role }));
    this.logger.log(`Seeded ${role} user '${username}'`);
  }

  async validateUser(username: string, password: string): Promise<AuthUser | null> {
    const user = await this.users.findOne({ where: { username } });
    if (!user) {
      return null;
    }
    const matches = await bcrypt.compare(password, user.passwordHash);
    return matches ? { username: user.username, role: user.role } : null;
  }

  async login(body: LoginBody): Promise<LoginResponse> {
    const user = await this.validateUser(body.username, body.password);
    if (!user) {
      throw new UnauthorizedException("Invalid username or password");
    }
    const payload: JwtPayload = { sub: user.username, role: user.role };
    const accessToken = await this.jwt.signAsync(payload);
    return { accessToken, user };
  }
}
