// E2E tests run against a disposable database. Override with TEST_DATABASE_URL.
process.env.DATABASE_URL = process.env.TEST_DATABASE_URL ?? 'postgresql://givehope:givehope@localhost:5432/givehope_test?schema=public';
process.env.NODE_ENV = 'test';
process.env.JWT_ACCESS_SECRET = 'test-access-secret';
process.env.JWT_REFRESH_SECRET = 'test-refresh-secret';
process.env.PAYMENT_PROVIDERS = 'sandbox';
process.env.SANDBOX_WEBHOOK_SECRET = 'test-sandbox-secret';
process.env.EMAIL_TRANSPORT = 'log';
process.env.JOBS_ENABLED = 'false';
process.env.THROTTLE_LIMIT = '100000';
process.env.AUTH_THROTTLE_LIMIT = '100000';
process.env.NEW_CONVERSATION_LIMIT = '1000';
