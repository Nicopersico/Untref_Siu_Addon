import type { Config } from "jest";

const config: Config = {
  preset: "ts-jest",
  testEnvironment: "node",
  roots: ["<rootDir>/test"],
  testMatch: ["**/*.test.ts", "**/*.spec.ts"],
  collectCoverageFrom: [
    "app/**/*.ts",
    "!app/controladores/**/*.ts"
  ],
  coverageDirectory: "reports/coverage",
  verbose: true,
};

export default config;
