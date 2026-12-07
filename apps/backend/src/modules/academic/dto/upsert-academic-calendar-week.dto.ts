import { Type } from 'class-transformer';
import { IsBoolean, IsDateString, IsInt, IsOptional, IsString, IsUUID, Matches, Max, Min } from 'class-validator';
export class UpsertAcademicCalendarWeekDto {
  @IsOptional() @IsUUID() id?: string;
  @IsUUID() schoolYearId!: string;
  @IsOptional() @IsUUID() semesterId?: string | null;
  @IsString() @Matches(/^\d{4}-(0[1-9]|1[0-2])$/) monthKey!: string;
  @Type(() => Number) @IsInt() @Min(1) @Max(6) weekNumber!: number;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) semesterWeekNumber?: number | null;
  @IsDateString() startsAt!: string;
  @IsDateString() endsAt!: string;
  @Type(() => Boolean) @IsBoolean() isEffective!: boolean;
  @IsOptional() @IsString() description?: string | null;
}
