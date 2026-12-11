import { IsIn, IsNotEmpty, IsString, IsUUID, MaxLength } from 'class-validator';

export class CreateCounselingReferralDto {
  @IsUUID()
  studentId!: string;

  @IsString()
  @IsIn(['KEHADIRAN', 'AKADEMIK', 'PERILAKU', 'SOSIAL_EMOSIONAL', 'LAINNYA'])
  reason!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(1000)
  summary!: string;
}
