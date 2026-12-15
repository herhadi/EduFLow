import { IsIn, IsOptional, IsString, MinLength } from 'class-validator';

export class UpdateCounselingCaseDto {
  @IsIn(['ACTIVE', 'FOLLOW_UP', 'CLOSED'])
  status!: 'ACTIVE' | 'FOLLOW_UP' | 'CLOSED';

  @IsOptional()
  @IsString()
  @MinLength(5)
  reopenReason?: string;
}
