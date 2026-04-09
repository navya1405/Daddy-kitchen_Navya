import { nextJsConfig } from "@repo/eslint-config/next-js";

export default [
  ...nextJsConfig,
  {
    settings: {
      next: {
        rootDir: "apps/web",
      },
    },
  },
];
