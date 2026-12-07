import { QuizGradingPolicy, QuizQuestionType } from '@prisma/client';
import { Type } from 'class-transformer';
import { ArrayMinSize, IsArray, IsBoolean, IsDateString, IsEnum, IsInt, IsOptional, IsString, IsUUID, Max, MaxLength, Min, ValidateNested } from 'class-validator';
export class QuizOptionInputDto {
  @IsString() @MaxLength(500) label!: string;
  @IsOptional() @IsBoolean() isCorrect?: boolean;
}
export class QuizQuestionInputDto {
  @IsEnum(QuizQuestionType) type!: QuizQuestionType;
  @IsString() @MaxLength(5000) prompt!: string;
  @Type(() => Number) @Min(0.01) @Max(1000) points!: number;
  @IsOptional() @Type(() => Number) @IsInt() @Min(0) position?: number;
  @IsOptional() @IsBoolean() isShuffleable?: boolean;
  @IsOptional() @IsString() @MaxLength(2000) explanation?: string;
  @IsOptional() @IsArray() @ValidateNested({ each: true }) @Type(() => QuizOptionInputDto) options?: QuizOptionInputDto[];
}
export class SaveOnlineQuizDto {
  @IsOptional() @IsString() @MaxLength(5000) instructions?: string;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(600) durationMinutes?: number | null;
  @IsOptional() @IsDateString() opensAt?: string | null;
  @IsOptional() @IsDateString() closesAt?: string | null;
  @Type(() => Number) @IsInt() @Min(1) @Max(20) defaultAttempts!: number;
  @IsEnum(QuizGradingPolicy) gradingPolicy!: QuizGradingPolicy;
  @IsOptional() @IsBoolean() shuffleQuestions?: boolean;
  @IsOptional() @IsBoolean() shuffleOptions?: boolean;
  @IsArray() @ArrayMinSize(1) @ValidateNested({ each: true }) @Type(() => QuizQuestionInputDto) questions!: QuizQuestionInputDto[];
}
export class QuizStudentOverrideInputDto {
  @IsUUID() studentId!: string;
  @Type(() => Number) @IsInt() @Min(1) @Max(20) attemptsAllowed!: number;
  @IsOptional() @IsDateString() opensAt?: string | null;
  @IsOptional() @IsDateString() closesAt?: string | null;
  @IsOptional() @IsString() @MaxLength(500) reason?: string;
}
export class SaveQuizOverridesDto {
  @IsArray() @ValidateNested({ each: true }) @Type(() => QuizStudentOverrideInputDto) overrides!: QuizStudentOverrideInputDto[];
}
export class SaveQuizAnswersDto {
  @IsArray() answers!: Array<{ questionId: string; optionIds?: string[]; answerText?: string }>;
}
