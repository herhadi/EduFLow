import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { StorageModule } from '../../infrastructure/storage/storage.module';
import { TelegramModule } from '../../infrastructure/telegram/telegram.module';
import { NotificationModule } from '../notification/notification.module';
import { ReportingModule } from '../reporting/reporting.module';
import { ParentPortalModule } from '../parent-portal/parent-portal.module';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';

@Module({
  imports: [
    StorageModule,
    TelegramModule,
    NotificationModule,
    ReportingModule,
    ParentPortalModule,
    JwtModule.registerAsync({
      global: true,
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        secret: configService.getOrThrow<string>('JWT_SECRET'),
        signOptions: { expiresIn: '15m' },
      }),
    }),
  ],
  controllers: [AuthController],
  providers: [AuthService],
  exports: [AuthService],
})
export class AuthModule {}
