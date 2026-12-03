import {
  ConnectedSocket,
  MessageBody,
  OnGatewayConnection,
  OnGatewayDisconnect,
  OnGatewayInit,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import { randomUUID } from 'crypto';
import { Server, Socket } from 'socket.io';

interface RoomPayload {
  roomId?: string;
}

interface BroadcastPayload {
  text?: string;
}

const QUEUE_ROOM_PATTERN = /^queue_[A-Za-z0-9_-]{1,64}$/;

@WebSocketGateway({ cors: { origin: '*' } })
export class EventsGateway
  implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect
{
  @WebSocketServer()
  server: Server;

  afterInit() {
    console.log('[EventsGateway] Socket.IO gateway ініціалізовано (CORS: *)');
  }

  handleConnection(client: Socket) {
    console.log(`[EventsGateway] Клієнт підключився: ${client.id}`);
    client.emit('welcome', {
      socketId: client.id,
      connected: this.server.sockets.sockets.size,
      serverTime: new Date().toISOString(),
    });
  }

  handleDisconnect(client: Socket) {
    console.log(`[EventsGateway] Клієнт відключився: ${client.id}`);
  }

  @SubscribeMessage('ping')
  handlePing(@ConnectedSocket() client: Socket) {
    client.emit('pong', {
      socketId: client.id,
      timestamp: new Date().toISOString(),
      uptimeSeconds: Math.round(process.uptime()),
    });
  }

  @SubscribeMessage('broadcastNotification')
  handleBroadcast(
    @MessageBody() payload: string | BroadcastPayload,
    @ConnectedSocket() client: Socket,
  ) {
    const text = (typeof payload === 'string' ? payload : payload?.text || '').trim();
    if (!text) {
      client.emit('roomError', { message: 'Порожнє повідомлення не транслюється' });
      return;
    }

    const alert = {
      id: randomUUID(),
      text: text.slice(0, 500),
      from: client.id,
      at: new Date().toISOString(),
    };

    this.server.emit('globalAlert', alert);
    console.log(`[EventsGateway] Broadcast від ${client.id}: ${alert.text}`);
  }

  @SubscribeMessage('joinRoom')
  handleJoinRoom(
    @MessageBody() payload: string | RoomPayload,
    @ConnectedSocket() client: Socket,
  ) {
    const roomId = this.readRoomId(payload);
    if (!roomId) {
      client.emit('roomError', {
        message: 'Назва кімнати має формат queue_<eventId>',
      });
      return;
    }

    client.join(roomId);
    const members = this.server.sockets.adapter.rooms.get(roomId)?.size || 1;
    console.log(
      `[EventsGateway] Клієнт ${client.id} приєднався до кімнати: ${roomId} (${members})`,
    );

    client.emit('roomJoined', {
      roomId,
      members,
      joinedAt: new Date().toISOString(),
    });
    this.server.to(roomId).emit('roomPresence', { roomId, members });
  }

  @SubscribeMessage('leaveRoom')
  handleLeaveRoom(
    @MessageBody() payload: string | RoomPayload,
    @ConnectedSocket() client: Socket,
  ) {
    const roomId = this.readRoomId(payload);
    if (!roomId) {
      client.emit('roomError', { message: 'Не вказано кімнату для виходу' });
      return;
    }

    client.leave(roomId);
    const members = this.server.sockets.adapter.rooms.get(roomId)?.size || 0;
    console.log(
      `[EventsGateway] Клієнт ${client.id} вийшов з кімнати: ${roomId} (${members})`,
    );

    client.emit('roomLeft', { roomId, members });
    this.server.to(roomId).emit('roomPresence', { roomId, members });
  }

  /**
   * Точка входу для сервісів: подія йде лише сокетам конкретної кімнати.
   */
  emitToRoom(roomId: string, event: string, data: unknown) {
    this.server.to(roomId).emit(event, data);
    const members = this.server.sockets.adapter.rooms.get(roomId)?.size || 0;
    console.log(
      `[EventsGateway] Сповіщення надіслано в кімнату ${roomId}: ` +
        `{ event: '${event}', members: ${members} }`,
    );
  }

  getStats() {
    const rooms = Array.from(this.server.sockets.adapter.rooms.entries())
      .filter(([name]) => name.startsWith('queue_'))
      .map(([name, sockets]) => ({ room: name, members: sockets.size }))
      .sort((a, b) => b.members - a.members);

    return {
      activeSockets: this.server.sockets.sockets.size,
      activeRooms: rooms.length,
      rooms,
    };
  }

  private readRoomId(payload: string | RoomPayload): string | null {
    const raw = typeof payload === 'string' ? payload : payload?.roomId;
    const roomId = String(raw || '').trim();
    return QUEUE_ROOM_PATTERN.test(roomId) ? roomId : null;
  }
}
