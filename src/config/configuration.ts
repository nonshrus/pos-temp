import { ItemFreeBranchEntity } from 'src/modules/item-free/entities/item-free-branch.entity';
import { ItemFreeEntity } from 'src/modules/item-free/entities/item-free.entity';

export function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

export function getEnvNumber(name: string, defaultValue: number): number {
  const value = process.env[name];
  if (value === undefined) return defaultValue;
  const num = Number(value);
  if (isNaN(num)) {
    throw new Error(`Environment variable ${name} must be a number`);
  }
  return num;
}

const NODE_ENV = process.env.NODE_ENV || 'development';
if (!['development', 'production', 'test'].includes(NODE_ENV)) {
  throw new Error(`NODE_ENV must be one of development, production, test`);
}

export default () => ({
  port: getEnvNumber('PORT', 3000),
  databaseMypos: {
    name: 'databaseMypos',
    type: 'mysql',
    host: requireEnv('DATABASE_MYPOS_HOST'),
    port: getEnvNumber('DATABASE_MYPOS_PORT', 3306),
    database: requireEnv('DATABASE_MYPOS_NAME'),
    username: requireEnv('DATABASE_MYPOS_USERNAME'),
    password: requireEnv('DATABASE_MYPOS_PASSWORD'),
    entities: ['dist/**/*.entity{.ts,.js}'],
    dateStrings: true,
    logging: NODE_ENV !== 'production' ? ['error', 'schema'] : false,
    // debugger: true,
    // entities: [ItemFreeEntity, ItemFreeBranchEntity],
    // synchronize: true,
  },
  accountBillPayment: requireEnv('ACCOUNT_BILL_PAYMENT'),
});
