import 'dotenv/config';

export const env = {
  port: Number(process.env.PORT || 4000),
  databaseUrl: process.env.DATABASE_URL || 'postgres://flowops:flowops@localhost:5433/flowops',
  jwtSecret: process.env.JWT_SECRET || 'flowops-development-secret'
};
