import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

@Schema({ timestamps: true, collection: 'module_test_configs' })
export class ModuleTestConfig extends Document {
  @Prop({ required: true, trim: true })
  course_name: string;

  @Prop({ default: 'All Batches', trim: true })
  batch: string;

  @Prop({ required: true, trim: true })
  module_id: string;

  @Prop({ type: Number, default: 1 })
  module_number: number;

  @Prop({ type: Boolean, default: false })
  is_enabled: boolean;

  @Prop({ type: Number, default: 30 })
  duration_minutes: number;

  @Prop({ type: Number, default: 60 })
  pass_percentage: number;
}

export const ModuleTestConfigSchema = SchemaFactory.createForClass(ModuleTestConfig);
ModuleTestConfigSchema.index({ course_name: 1, batch: 1, module_id: 1 }, { unique: true });

@Schema({ timestamps: true, collection: 'module_questions' })
export class ModuleQuestion extends Document {
  @Prop({ required: true, index: true })
  module_id: string;

  @Prop({ trim: true })
  course_name?: string;

  @Prop({ default: 'mcq' })
  type: string;

  @Prop({ required: true })
  question_text: string;

  @Prop({ type: [String], required: true })
  options: string[];

  @Prop({ type: Number, required: true })
  correct_answer: number;

  @Prop({ type: Number, default: 5 })
  marks: number;

  @Prop({ default: 'General' })
  topic?: string;

  @Prop({ default: 'medium' })
  difficulty: string;
}

export const ModuleQuestionSchema = SchemaFactory.createForClass(ModuleQuestion);

@Schema({ timestamps: true, collection: 'student_module_attempts' })
export class StudentModuleAttempt extends Document {
  @Prop({ required: true, index: true })
  student_id: string;

  @Prop({ required: true })
  course_name: string;

  @Prop({ required: true })
  module_id: string;

  @Prop({ type: Number, default: 1 })
  module_number: number;

  @Prop({ type: Object, default: {} })
  answers: Record<string, number>;

  @Prop({ type: Number, required: true })
  score_percentage: number;

  @Prop({ type: Number, required: true })
  marks_obtained: number;

  @Prop({ type: Number, required: true })
  total_marks: number;

  @Prop({ type: Boolean, default: false })
  is_passed: boolean;
}

export const StudentModuleAttemptSchema = SchemaFactory.createForClass(StudentModuleAttempt);
StudentModuleAttemptSchema.index({ student_id: 1, course_name: 1, module_id: 1 });
