import { appConfig } from '@/config/env';
import { createAwsServices } from './awsAdapters';
import { createDemoServices } from './demoAdapters';
import type { AppServices } from './interfaces';

export const services: AppServices = appConfig.demoMode
  ? createDemoServices()
  : createAwsServices();
