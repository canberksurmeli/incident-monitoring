import { REALTIME_NAMESPACE } from "@incident/shared";
import { Logger } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import { OnGatewayConnection, OnGatewayInit, WebSocketGateway } from "@nestjs/websockets";
import { Server, Socket } from "socket.io";
import { JwtPayload } from "../auth/auth.types";
import { RealtimeService } from "./realtime.service";

/**
 * socket.io gateway for dashboard live updates. The handshake is authenticated
 * with the same JWT as the REST API (token in `handshake.auth.token`); the
 * frontend re-syncs over REST on (re)connect, so this only carries deltas.
 */
@WebSocketGateway({
  namespace: REALTIME_NAMESPACE,
  cors: { origin: true, credentials: true },
})
export class RealtimeGateway implements OnGatewayInit, OnGatewayConnection {
  private readonly logger = new Logger(RealtimeGateway.name);

  constructor(
    private readonly realtime: RealtimeService,
    private readonly jwt: JwtService,
  ) {}

  afterInit(server: Server): void {
    this.realtime.bind(server);
    this.logger.log(`Realtime gateway ready on ${REALTIME_NAMESPACE}`);
  }

  handleConnection(socket: Socket): void {
    const token =
      (socket.handshake.auth?.token as string | undefined) ??
      (socket.handshake.query?.token as string | undefined);
    if (!token) {
      socket.disconnect(true);
      return;
    }
    try {
      this.jwt.verify<JwtPayload>(token);
    } catch {
      socket.disconnect(true);
    }
  }
}
