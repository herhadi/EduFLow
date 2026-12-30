import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { PERMISSIONS_KEY } from '../decorators/permissions.decorator';
import { RequestWithUser } from '../../core/http/request-with-user';

@Injectable()
export class PermissionsGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext) {
    const requiredPermissions =
      this.reflector.getAllAndOverride<string[]>(PERMISSIONS_KEY, [
        context.getHandler(),
        context.getClass(),
      ]) ?? [];

    if (!requiredPermissions.length) {
      return true;
    }

    const request = context.switchToHttp().getRequest<RequestWithUser>();
    const grantedPermissions = new Set(request.user?.permissions ?? []);

    // Root and Super Admin are system/technical roles, not KBM actors.
    // Enforce this at the API boundary so broad Root grants cannot bypass the separation.
    const systemOnlyRoles = new Set(['root', 'super admin', 'super_admin', 'super_administrator', 'super administrator']);
    const isSystemOnly = (request.user?.roles ?? []).some((role) => systemOnlyRoles.has(role.trim().toLowerCase()));
    const kbmPermissions = new Set([
      'academic.read', 'academic.manage', 'academic.import.manage',
      'schedule.read', 'schedule.manage',
      'agenda.read', 'agenda.generate',
      'attendance.read', 'attendance.manage',
      'teaching-plan.read', 'teaching-plan.manage', 'teaching-plan.review',
      'teaching_journal.read_own', 'teaching_journal.manage_own', 'teaching_journal.read_school',
      'class_journal.read_assigned', 'class_journal.read_school', 'class_journal_note.manage_assigned',
      'student-grade.read', 'student-grade.manage', 'student-grade.approve',
      'student-leave.read', 'student-leave.manage', 'student-leave.review',
      'class-status.read', 'class-status.manage',
      'student-promotion.read', 'student-promotion.recommend', 'student-promotion.finalize',
    ]);
    if (isSystemOnly && requiredPermissions.some((permission) => kbmPermissions.has(permission))) {
      throw new ForbiddenException('Root dan Super Administrator tidak memiliki kewenangan KBM.');
    }
    if (
      (request.user?.roles ?? []).some((role) => role.trim().toLowerCase() === 'root') &&
      requiredPermissions.some((permission) => permission.startsWith('academic-calendar.'))
    ) {
      throw new ForbiddenException('Root tidak memiliki akses Kalender Pendidikan.');
    }

    if (
      requiredPermissions.every((permission) =>
        grantedPermissions.has(permission),
      )
    ) {
      return true;
    }

    throw new ForbiddenException('Permission denied');
  }
}
