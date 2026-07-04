// Two Jest projects:
//  - "data": pure-Node logic (repo, parsers) tested against the official SQLite WASM
//    build (ships FTS5, no native toolchain). That package is ESM-only, so this project
//    runs in Jest's ESM mode (see the `test` script: node --experimental-vm-modules).
//  - Component tests (jest-expo) will be added alongside UI work; kept out of the
//    default logic run so the offline core stays independently verifiable.
module.exports = {
  projects: [
    {
      displayName: 'data',
      testEnvironment: 'node',
      testMatch: ['<rootDir>/src/**/__tests__/**/*.test.ts'],
      extensionsToTreatAsEsm: ['.ts'],
      transform: {
        // Self-contained tsconfig (does NOT extend expo/tsconfig.base) so logic tests
        // compile in plain Node without the RN/Expo type graph installed.
        '^.+\\.ts$': ['ts-jest', { useESM: true, tsconfig: '<rootDir>/tsconfig.jest.json' }],
      },
    },
  ],
};
