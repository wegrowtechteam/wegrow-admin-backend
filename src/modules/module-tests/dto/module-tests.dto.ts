import {
  IsArray,
  IsBoolean,
  IsInt,
  IsObject,
  IsOptional,
  IsString,
  Max,
  Min,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';

export class UpdateModuleControlDto {
  @IsString()
  course_name: string;

  @IsOptional()
  @IsString()
  batch?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  module_number?: number;

  @IsOptional()
  @IsBoolean()
  is_enabled?: boolean;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(180)
  duration_minutes?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(100)
  pass_percentage?: number;
}

export class QuestionItemDto {
  @IsString()
  question_text: string;

  @IsArray()
  @IsString({ each: true })
  options: string[];

  @IsInt()
  @Min(0)
  @Max(3)
  correct_answer: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  marks?: number;

  @IsOptional()
  @IsString()
  topic?: string;

  @IsOptional()
  @IsString()
  difficulty?: string;
}

export class BulkUploadQuestionsDto {
  @IsOptional()
  @IsString()
  course_name?: string;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => QuestionItemDto)
  questions: QuestionItemDto[];
}

export class SubmitModuleTestDto {
  @IsString()
  course_name: string;

  @IsInt()
  @Min(1)
  module_number: number;

  @IsObject()
  answers: Record<string, number>;
}
