import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ModuleTestsService } from './module-tests.service';
import {
  BulkUploadQuestionsDto,
  SubmitModuleTestDto,
  UpdateModuleControlDto,
} from './dto/module-tests.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/permissions.decorator';

@UseGuards(JwtAuthGuard)
@Controller('module-tests')
export class ModuleTestsController {
  constructor(private readonly service: ModuleTestsService) {}

  // ==================== STAFF / ADMIN ====================

  @Get('control')
  getControlList(
    @Query('course') course: string,
    @Query('batch') batch = 'All Batches',
  ): Promise<any[]> {
    return this.service.getControlList(course, batch);
  }

  @Patch('control/:moduleId')
  updateControl(
    @Param('moduleId') moduleId: string,
    @Body() dto: UpdateModuleControlDto,
  ): Promise<any> {
    return this.service.updateControl(moduleId, dto);
  }

  @Get(':moduleId/questions')
  getQuestions(@Param('moduleId') moduleId: string) {
    return this.service.getQuestionsForStaff(moduleId);
  }

  @Post(':moduleId/questions/bulk')
  addQuestionsBulk(
    @Param('moduleId') moduleId: string,
    @Body() dto: BulkUploadQuestionsDto,
  ) {
    return this.service.addQuestionsBulk(moduleId, dto);
  }

  @Delete(':moduleId/questions/:questionId')
  deleteQuestion(
    @Param('moduleId') moduleId: string,
    @Param('questionId') questionId: string,
  ) {
    return this.service.deleteQuestion(moduleId, questionId);
  }

  @Delete(':moduleId/questions')
  clearQuestions(@Param('moduleId') moduleId: string) {
    return this.service.clearQuestions(moduleId);
  }

  // ==================== STUDENT ====================

  @Get('student')
  getStudentModules(
    @CurrentUser() user: any,
    @Query('course') course: string,
    @Query('batch') batch = 'All Batches',
  ) {
    const studentId = String(user?.id || user?._id || user?.sub || 'current_student');
    return this.service.getStudentModuleStatus(studentId, course, batch);
  }

  @Get('student/:moduleId/start')
  startStudentTest(
    @CurrentUser() user: any,
    @Param('moduleId') moduleId: string,
    @Query('course') course: string,
    @Query('batch') batch = 'All Batches',
  ): Promise<any> {
    const studentId = String(user?.id || user?._id || user?.sub || 'current_student');
    return this.service.startStudentModuleTest(studentId, course, moduleId, batch);
  }

  @Post('student/:moduleId/submit')
  submitStudentTest(
    @CurrentUser() user: any,
    @Param('moduleId') moduleId: string,
    @Body() dto: SubmitModuleTestDto,
  ) {
    const studentId = String(user?.id || user?._id || user?.sub || 'current_student');
    return this.service.submitStudentModuleTest(studentId, moduleId, dto);
  }
}
