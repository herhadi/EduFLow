import { IsIn } from 'class-validator';

export class UpdateCounselingCaseDto {
  @IsIn(['ACTIVE', 'FOLLOW_UP', 'CLOSED'])
  status!: 'ACTIVE' | 'FOLLOW_UP' | 'CLOSED';
}
