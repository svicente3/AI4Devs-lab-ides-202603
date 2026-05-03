module.exports = {
  roots: ['<rootDir>/src'],
  setupFiles: ['<rootDir>/src/tests/jest.env.js'],
  setupFilesAfterEnv: ['<rootDir>/jest.afterEnv.ts'],
  testEnvironment: 'node',
  testTimeout: 30000,
  transform: {
    '^.+\\.tsx?$': 'ts-jest',
  },
  testRegex: '/tests/.*\\.(test|spec)\\.tsx?$',
  moduleFileExtensions: ['ts', 'tsx', 'js', 'jsx', 'json', 'node'],
};