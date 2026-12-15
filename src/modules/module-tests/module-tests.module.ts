import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { AuthModule } from '../auth/auth.module';
import {
  ModuleQuestion,
  ModuleQuestionSchema,
  ModuleTestConfig,
  ModuleTestConfigSchema,
  StudentModuleAttempt,
  StudentModuleAttemptSchema,
} from './schemas/module-test.schema';
import { ModuleTestsService } from './module-tests.service';
import { ModuleTestsController } from './module-tests.controller';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: ModuleTestConfig.name, schema: ModuleTestConfigSchema },
      { name: ModuleQuestion.name, schema: ModuleQuestionSchema },
      { name: StudentModuleAttempt.name, schema: StudentModuleAttemptSchema },
    ]),
    AuthModule,
  ],
  controllers: [ModuleTestsController],
  providers: [ModuleTestsService],
  exports: [ModuleTestsService],
})
export class ModuleTestsModule {}
