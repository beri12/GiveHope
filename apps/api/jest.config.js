/** Unit tests: test/unit. E2E tests: test/e2e (need DATABASE_URL pointing at a disposable test database). */
const base = { preset: 'ts-jest', testEnvironment: 'node', rootDir: '.', moduleFileExtensions: ['ts', 'js', 'json'] };
module.exports = {
  projects: [
    { ...base, displayName: 'unit', testMatch: ['<rootDir>/test/unit/**/*.spec.ts'] },
    { ...base, displayName: 'e2e', testMatch: ['<rootDir>/test/e2e/**/*.e2e-spec.ts'], setupFiles: ['<rootDir>/test/e2e/env.ts'] },
  ],
};
