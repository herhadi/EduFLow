import { Type } from 'class-transformer';
import { ArrayMinSize, IsArray, IsNumber, IsUUID, Max, Min, ValidateNested } from 'class-validator';
export class QuizAnswerGradeDto {
  @IsUUID() questionId!: string;
  @Type(() => Number) @IsNumber() @Min(0) @Max(1000) awarded!: number;
}
export class GradeQuizAttemptDto {
  @IsArray() @ArrayMinSize(1) @ValidateNested({ each: true }) @Type(() => QuizAnswerGradeDto) answers!: QuizAnswerGradeDto[];
}
