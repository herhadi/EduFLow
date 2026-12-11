import { IsNotEmpty, IsString, IsUUID, MaxLength } from 'class-validator';

export class CreateCounselingReferralDto {
  @IsUUID()
  studentId!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  reason!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(1000)
  summary!: string;
}
