import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import {
  ModuleQuestion,
  ModuleTestConfig,
  StudentModuleAttempt,
} from './schemas/module-test.schema';
import {
  BulkUploadQuestionsDto,
  SubmitModuleTestDto,
  UpdateModuleControlDto,
} from './dto/module-tests.dto';

@Injectable()
export class ModuleTestsService {
  constructor(
    @InjectModel(ModuleTestConfig.name)
    private readonly configModel: Model<ModuleTestConfig>,
    @InjectModel(ModuleQuestion.name)
    private readonly questionModel: Model<ModuleQuestion>,
    @InjectModel(StudentModuleAttempt.name)
    private readonly attemptModel: Model<StudentModuleAttempt>,
  ) {}

  // ==================== STAFF / ADMIN ====================

  async getControlList(courseName: string, batch = 'All Batches'): Promise<any[]> {
    const configs = await this.configModel
      .find({ course_name: courseName, batch })
      .sort({ module_number: 1 })
      .lean();

    const counts = await this.questionModel.aggregate([
      { $group: { _id: '$module_id', count: { $sum: 1 } } },
    ]);
    const countMap = new Map<string, number>(
      counts.map((c: any) => [String(c._id), Number(c.count)]),
    );

    return configs.map((c) => ({
      ...c,
      question_count: countMap.get(c.module_id) || 0,
    }));
  }

  async updateControl(moduleId: string, dto: UpdateModuleControlDto): Promise<any> {
    const batch = dto.batch || 'All Batches';
    const questionCount = await this.questionModel.countDocuments({
      module_id: moduleId,
    });

    if (dto.is_enabled === true && questionCount === 0) {
      throw new BadRequestException(
        'No questions available for this module. Please add questions first.',
      );
    }

    const updateFields: Partial<ModuleTestConfig> = {
      course_name: dto.course_name,
      batch,
      module_id: moduleId,
    };
    if (dto.module_number !== undefined) updateFields.module_number = dto.module_number;
    if (dto.is_enabled !== undefined) updateFields.is_enabled = dto.is_enabled;
    if (dto.duration_minutes !== undefined)
      updateFields.duration_minutes = dto.duration_minutes;
    if (dto.pass_percentage !== undefined)
      updateFields.pass_percentage = dto.pass_percentage;

    const saved = await this.configModel
      .findOneAndUpdate(
        { course_name: dto.course_name, batch, module_id: moduleId },
        { $set: updateFields },
        { new: true, upsert: true, setDefaultsOnInsert: true },
      )
      .lean();

    return { ...saved, question_count: questionCount };
  }

  async getQuestionsForStaff(moduleId: string) {
    return this.questionModel
      .find({ module_id: moduleId })
      .sort({ createdAt: 1 })
      .lean();
  }

  async addQuestionsBulk(moduleId: string, dto: BulkUploadQuestionsDto) {
    const docs = dto.questions.map((q) => ({
      module_id: moduleId,
      course_name: dto.course_name,
      type: 'mcq',
      question_text: q.question_text,
      options: q.options,
      correct_answer: q.correct_answer,
      marks: q.marks ?? 5,
      topic: q.topic || 'General',
      difficulty: q.difficulty || 'medium',
    }));

    const saved = await this.questionModel.insertMany(docs);
    const totalCount = await this.questionModel.countDocuments({
      module_id: moduleId,
    });

    return { added: saved.length, question_count: totalCount, questions: saved };
  }

  async deleteQuestion(moduleId: string, questionId: string) {
    await this.questionModel.deleteOne({ _id: questionId, module_id: moduleId });
    const totalCount = await this.questionModel.countDocuments({
      module_id: moduleId,
    });
    return { question_count: totalCount };
  }

  async clearQuestions(moduleId: string) {
    await this.questionModel.deleteMany({ module_id: moduleId });
    return { question_count: 0 };
  }

  // ==================== STUDENT ====================

  async getStudentModuleStatus(
    studentId: string,
    courseName: string,
    batch = 'All Batches',
  ) {
    const configs = await this.configModel
      .find({ course_name: courseName, batch })
      .sort({ module_number: 1 })
      .lean();

    const attempts = await this.attemptModel
      .find({ student_id: studentId, course_name: courseName })
      .sort({ createdAt: -1 })
      .lean();

    const passedModuleNumbers = new Set(
      attempts.filter((a) => a.is_passed).map((a) => a.module_number),
    );

    return configs.map((c) => {
      const isUnlocked =
        c.module_number <= 1 || passedModuleNumbers.has(c.module_number - 1);
      const modAttempts = attempts.filter((a) => a.module_id === c.module_id);
      const bestScore = modAttempts.length
        ? Math.max(...modAttempts.map((a) => a.score_percentage))
        : null;

      return {
        module_id: c.module_id,
        module_number: c.module_number,
        is_enabled: c.is_enabled,
        is_unlocked: isUnlocked,
        duration_minutes: c.duration_minutes,
        pass_percentage: c.pass_percentage,
        has_passed: passedModuleNumbers.has(c.module_number),
        best_score: bestScore,
      };
    });
  }

  async startStudentModuleTest(
    studentId: string,
    courseName: string,
    moduleId: string,
    batch = 'All Batches',
  ): Promise<any> {
    const config = await this.configModel
      .findOne({ course_name: courseName, batch, module_id: moduleId })
      .lean();

    if (!config || !config.is_enabled) {
      throw new ForbiddenException('This module test is not enabled by your mentor.');
    }

    if (config.module_number > 1) {
      const prevPassed = await this.attemptModel
        .findOne({
          student_id: studentId,
          course_name: courseName,
          module_number: config.module_number - 1,
          is_passed: true,
        })
        .lean();

      if (!prevPassed) {
        throw new ForbiddenException(
          `Pass Module ${config.module_number - 1} first to unlock this test.`,
        );
      }
    }

    const questions = await this.questionModel
      .find({ module_id: moduleId })
      .sort({ createdAt: 1 })
      .lean();

    if (questions.length === 0) {
      throw new NotFoundException('No questions found for this module.');
    }

    const sanitizedQuestions = questions.map(({ correct_answer, ...rest }) => rest);

    return {
      module_id: moduleId,
      duration_minutes: config.duration_minutes,
      pass_percentage: config.pass_percentage,
      total_questions: sanitizedQuestions.length,
      questions: sanitizedQuestions,
    };
  }

  async submitStudentModuleTest(
    studentId: string,
    moduleId: string,
    dto: SubmitModuleTestDto,
  ) {
    const config = await this.configModel
      .findOne({ course_name: dto.course_name, module_id: moduleId })
      .lean();
    const passThreshold = config?.pass_percentage ?? 60;

    const questions = await this.questionModel
      .find({ module_id: moduleId })
      .lean();
    if (questions.length === 0) {
      throw new NotFoundException('No questions found for grading.');
    }

    let marksObtained = 0;
    let totalMarks = 0;

    for (const q of questions) {
      const qMarks = q.marks || 5;
      totalMarks += qMarks;
      const qId = String(q._id);
      if (dto.answers?.[qId] === q.correct_answer) {
        marksObtained += qMarks;
      }
    }

    const scorePercentage =
      totalMarks > 0 ? Math.round((marksObtained / totalMarks) * 100) : 0;
    const isPassed = scorePercentage >= passThreshold;

    const attempt = await this.attemptModel.create({
      student_id: studentId,
      course_name: dto.course_name,
      module_id: moduleId,
      module_number: dto.module_number,
      answers: dto.answers,
      score_percentage: scorePercentage,
      marks_obtained: marksObtained,
      total_marks: totalMarks,
      is_passed: isPassed,
    });

    return {
      attempt_id: attempt._id,
      score_percentage: scorePercentage,
      marks_obtained: marksObtained,
      total_marks: totalMarks,
      is_passed: isPassed,
      answers_unlocked: isPassed,
      questions: isPassed ? questions : undefined,
    };
  }
}
