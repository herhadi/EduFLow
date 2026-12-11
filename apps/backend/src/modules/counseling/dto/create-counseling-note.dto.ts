import { IsDateString, IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class CreateCounselingNoteDto {
  @IsDateString()
  sessionDate!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(10000)
  content!: string;
}
