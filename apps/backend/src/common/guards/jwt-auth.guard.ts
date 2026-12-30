import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { IS_PUBLIC_KEY } from '../decorators/public.decorator';
import { RequestWithUser } from '../../core/http/request-with-user';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly jwtService: JwtService,
    private readonly prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext) {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (isPublic) {
      return true;
    }

    const request = context.switchToHttp().getRequest<RequestWithUser>();
    const [type, token] = request.headers.authorization?.split(' ') ?? [];

    if (type !== 'Bearer' || !token) {
      throw new UnauthorizedException();
    }

    try {
      const payload = await this.jwtService.verifyAsync<{ id: string; authVersion?: number }>(token);
      const user = await this.prisma.user.findFirst({
        where: { id: payload.id, deletedAt: null },
        select: { authVersion: true },
      });

      if (!user || payload.authVersion !== user.authVersion) {
        throw new UnauthorizedException('Sesi telah berubah. Silakan login kembali.');
      }

      request.user = payload as RequestWithUser['user'];
    } catch {
      throw new UnauthorizedException('Token tidak valid atau sesi telah dicabut.');
    }

    return true;
  }
}
