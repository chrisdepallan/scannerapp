// Two Jest projects:
//  - "data": pure-Node logic (repo, parsers) tested against better-sqlite3.
//    These need no React Native runtime, so they run fast under ts-jest/node.
//  - Component tests (jest-expo) will be added alongside UI work; kept out of the
//    default logic run so the offline core stays independently verifiable.
module.exports = {
  projects: [
    {
      displayName: 'data',
      preset: 'ts-jest',
      testEnvironment: 'node',
      testMatch: ['<rootDir>/src/**/__tests__/**/*.test.ts'],
      transform: {
        '^.+\\.ts$': [
          'ts-jest',
          {
            tsconfig: {
              // Repo/logic tests only ever run in Node, so we can relax the RN-y
              // module settings and just compile plain TS/CommonJS.
              module: 'commonjs',
              esModuleInterop: true,
              strict: true,
              skipLibCheck: true,
            },
          },
        ],
      },
    },
  ],
};
