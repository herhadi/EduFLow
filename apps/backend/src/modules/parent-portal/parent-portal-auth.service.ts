import { Injectable, UnauthorizedException, BadRequestException, ConflictException } from '@nestjs/common';
import { createHash, randomBytes, randomInt } from 'node:crypto';
import { PrismaService } from '../../prisma/prisma.service';
import { TelegramBotService } from '../../infrastructure/telegram/telegram-bot.service';

const sha256 = (value: string) => createHash('sha256').update(value).digest('hex');

@Injectable()
export class ParentPortalAuthService {
  constructor(private readonly prisma: PrismaService, private readonly telegram: TelegramBotService) {}

  async generateActivationCodes() {
    const guardians = await this.prisma.guardian.findMany({
      where: { isActive: true, deletedAt: null, telegramId: null, OR: [{ portalActivationCodeHash: null }, { portalActivationExpiresAt: { lte: new Date() } }] },
      select: { id: true, name: true, phone: true, email: true },
      orderBy: { name: 'asc' },
    });
    const results: Array<{ guardianId: string; name: string; code: string }> = [];
    for (const guardian of guardians) {
      const code = randomBytes(6).toString('hex').toUpperCase();
      await this.prisma.guardian.update({
        where: { id: guardian.id },
        data: { portalActivationCodeHash: sha256(code), portalActivationExpiresAt: new Date(Date.now() + 90 * 86400000) },
      });
      results.push({ guardianId: guardian.id, name: guardian.name, code });
    }
    return { data: results, message: `${results.length} kode aktivasi dibuat. Bagikan kode secara privat kepada wali yang bersangkutan.` };
  }

  async searchGuardiansForRecovery(queryInput: string) {
    const query = queryInput.trim();
    if (query.length < 2) throw new BadRequestException('Masukkan minimal 2 karakter untuk pencarian wali.');
    const guardians = await this.prisma.guardian.findMany({
      where: {
        isActive: true,
        deletedAt: null,
        OR: [
          { name: { contains: query, mode: 'insensitive' } },
          { phone: { contains: query } },
          { email: { contains: query, mode: 'insensitive' } },
        ],
      },
      select: { id: true, name: true, phone: true, email: true, telegramLinkedAt: true },
      orderBy: { name: 'asc' },
      take: 20,
    });
    return { data: guardians.map((guardian) => ({
      id: guardian.id,
      name: guardian.name,
      phone: guardian.phone ? `${guardian.phone.slice(0, 3)}••••${guardian.phone.slice(-2)}` : null,
      email: guardian.email ? `${guardian.email.slice(0, 2)}•••@${guardian.email.split('@')[1] ?? ''}` : null,
      telegramLinked: Boolean(guardian.telegramLinkedAt),
    })) };
  }

  async recoverTelegramAccess(guardianId: string, verificationNote: string, actorUserId: string) {
    const note = verificationNote.trim();
    if (note.length < 10) throw new BadRequestException('Catatan verifikasi wajib diisi minimal 10 karakter.');
    const guardian = await this.prisma.guardian.findFirst({
      where: { id: guardianId, isActive: true, deletedAt: null },
      select: { id: true, name: true, telegramLinkedAt: true },
    });
    if (!guardian) throw new BadRequestException('Data wali tidak ditemukan atau tidak aktif.');
    if (!guardian.telegramLinkedAt) throw new BadRequestException('Wali ini belum memiliki Telegram tertaut. Gunakan aktivasi massal.');

    const code = randomBytes(6).toString('hex').toUpperCase();
    await this.prisma.$transaction(async (tx) => {
      const reset = await tx.guardian.updateMany({
        where: { id: guardian.id, telegramLinkedAt: { not: null }, isActive: true, deletedAt: null },
        data: {
          telegramId: null,
          telegramLinkedAt: null,
          portalActivationCodeHash: sha256(code),
          portalActivationExpiresAt: new Date(Date.now() + 90 * 86400000),
          portalTelegramLinkTokenHash: null,
          portalTelegramLinkExpiresAt: null,
          portalOtpHash: null,
          portalOtpExpiresAt: null,
          portalOtpSentAt: null,
          portalOtpAttempts: 0,
          portalSessionTokenHash: null,
          portalSessionExpiresAt: null,
        },
      });
      if (reset.count !== 1) throw new BadRequestException('Status Telegram wali berubah. Muat ulang pencarian sebelum mencoba kembali.');
      await tx.auditLog.create({ data: {
        userId: actorUserId,
        action: 'parent_portal.telegram_recovery',
        entityType: 'Guardian',
        entityId: guardian.id,
        before: { telegramLinked: true },
        after: { telegramLinked: false, activationCodeIssued: true, verificationNote: note },
      } });
    });
    return {
      data: { guardianId: guardian.id, name: guardian.name, code },
      message: 'Akses Telegram lama diputus. Berikan kode aktivasi baru secara langsung kepada wali setelah verifikasi identitas.',
    };
  }

  async startActivation(codeInput: string) {
    const code = codeInput.trim().toUpperCase();
    if (!/^[A-F0-9]{12}$/.test(code)) throw new BadRequestException('Kode aktivasi tidak valid.');
    const guardian = await this.prisma.guardian.findFirst({
      where: { portalActivationCodeHash: sha256(code), portalActivationExpiresAt: { gt: new Date() }, isActive: true, deletedAt: null },
      select: { id: true },
    });
    if (!guardian) throw new UnauthorizedException('Kode aktivasi tidak valid atau sudah kedaluwarsa.');
    if (!this.telegram.isConfigured()) throw new BadRequestException('Layanan Telegram sekolah belum tersedia.');
    const token = randomBytes(32).toString('hex');
    await this.prisma.guardian.update({ where: { id: guardian.id }, data: {
      portalTelegramLinkTokenHash: sha256(token), portalTelegramLinkExpiresAt: new Date(Date.now() + 15 * 60000),
    } });
    const username = process.env.TELEGRAM_BOT_USERNAME?.replace(/^@/, '');
    if (!username) throw new BadRequestException('Username bot Telegram sekolah belum dikonfigurasi.');
    return { data: { botUrl: `https://t.me/${username}?start=wali_${token}` }, message: 'Buka bot Telegram EduFlow dan tekan Start untuk menghubungkan akun wali.' };
  }

  async confirmTelegramActivation(token: string, telegramId: string) {
    const guardian = await this.prisma.guardian.findFirst({
      where: { portalTelegramLinkTokenHash: sha256(token), portalTelegramLinkExpiresAt: { gt: new Date() }, isActive: true, deletedAt: null },
      select: { id: true },
    });
    if (!guardian) throw new UnauthorizedException('Tautan aktivasi Telegram tidak valid atau kedaluwarsa.');
    const linked = await this.prisma.guardian.findFirst({ where: { telegramId, id: { not: guardian.id }, deletedAt: null }, select: { id: true } });
    if (linked) throw new ConflictException('Telegram ini sudah terhubung dengan wali lain. Hubungi sekolah untuk pemulihan akun.');
    const linkedResult = await this.prisma.guardian.updateMany({
      where: { id: guardian.id, portalTelegramLinkTokenHash: sha256(token), portalTelegramLinkExpiresAt: { gt: new Date() } },
      data: {
        telegramId, telegramLinkedAt: new Date(), portalActivationCodeHash: null, portalActivationExpiresAt: null,
        portalTelegramLinkTokenHash: null, portalTelegramLinkExpiresAt: null,
      },
    });
    if (linkedResult.count !== 1) throw new UnauthorizedException('Tautan aktivasi sudah digunakan atau kedaluwarsa.');
    return true;
  }

  async requestOtp(contactInput: string) {
    const contact = contactInput.trim().toLowerCase();
    const guardian = await this.prisma.guardian.findFirst({
      where: { isActive: true, deletedAt: null, telegramId: { not: null }, OR: [{ email: contact }, { phone: contactInput.trim() }] },
      select: { id: true, telegramId: true, portalOtpSentAt: true },
    });
    const generic = { data: null, message: 'Jika kontak terdaftar dan Telegram sudah aktif, kode verifikasi akan dikirim ke Telegram.' };
    if (!guardian?.telegramId) return generic;
    if (guardian.portalOtpSentAt && Date.now() - guardian.portalOtpSentAt.getTime() < 60000) return generic;
    const otp = String(randomInt(100000, 1000000));
    await this.prisma.guardian.update({ where: { id: guardian.id }, data: {
      portalOtpHash: sha256(otp), portalOtpExpiresAt: new Date(Date.now() + 5 * 60000), portalOtpSentAt: new Date(), portalOtpAttempts: 0,
    } });
    await this.telegram.sendMessage(guardian.telegramId, `<b>Kode verifikasi Portal Wali EduFlow</b>\n\nKode OTP Anda: <code>${otp}</code>\nBerlaku selama 5 menit. Jangan berikan kode ini kepada siapa pun.`);
    return generic;
  }

  async verifyOtp(contactInput: string, otpInput: string) {
    const contact = contactInput.trim().toLowerCase();
    const otp = otpInput.trim();
    if (!/^\d{6}$/.test(otp)) throw new UnauthorizedException('Kode OTP tidak valid atau kedaluwarsa.');
    const guardian = await this.prisma.guardian.findFirst({
      where: { isActive: true, deletedAt: null, telegramId: { not: null }, OR: [{ email: contact }, { phone: contactInput.trim() }], portalOtpHash: sha256(otp), portalOtpExpiresAt: { gt: new Date() }, portalOtpAttempts: { lt: 5 } },
      select: { id: true },
    });
    if (!guardian) {
      const candidate = await this.prisma.guardian.findFirst({ where: { isActive: true, deletedAt: null, OR: [{ email: contact }, { phone: contactInput.trim() }], portalOtpExpiresAt: { gt: new Date() } }, select: { id: true, portalOtpAttempts: true } });
      if (candidate && candidate.portalOtpAttempts < 5) await this.prisma.guardian.update({ where: { id: candidate.id }, data: { portalOtpAttempts: { increment: 1 } } });
      throw new UnauthorizedException('Kode OTP tidak valid atau kedaluwarsa.');
    }
    const sessionToken = randomBytes(32).toString('hex');
    await this.prisma.guardian.update({ where: { id: guardian.id }, data: {
      portalOtpHash: null, portalOtpExpiresAt: null, portalOtpAttempts: 0, portalSessionTokenHash: sha256(sessionToken), portalSessionExpiresAt: new Date(Date.now() + 8 * 3600000),
    } });
    return { data: { accessToken: sessionToken }, message: 'Verifikasi berhasil.' };
  }

  async getGuardianIdFromSession(token?: string) {
    if (!token) throw new UnauthorizedException('Silakan verifikasi OTP terlebih dahulu.');
    const guardian = await this.prisma.guardian.findFirst({
      where: { portalSessionTokenHash: sha256(token), portalSessionExpiresAt: { gt: new Date() }, isActive: true, deletedAt: null },
      select: { id: true },
    });
    if (!guardian) throw new UnauthorizedException('Sesi Portal berakhir. Silakan minta OTP baru.');
    return guardian.id;
  }

  async handleTelegramStart(token: string, telegramId: string) {
    if (!token.startsWith('wali_')) return false;
    await this.confirmTelegramActivation(token.slice(5), telegramId);
    return true;
  }
}
