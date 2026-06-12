process.env.NODE_ENV ??= "test";
process.env.LOG_LEVEL ??= "silent";
process.env.APP_STAGE ??= "development";
process.env.APP_MARKET ??= "UK";
process.env.DEFAULT_MARKET ??= "UK";
process.env.APP_NAME ??= "daddys-kitchen-api-test";
process.env.API_PORT ??= "3001";
process.env.API_BASE_PATH ??= "/api/v1";
process.env.PUBLIC_APP_URL ??= "http://localhost:3000";
process.env.PUBLIC_API_URL ??= "http://localhost:3001";
process.env.UK_PUBLIC_URL ??= "http://uk.daddyskitchen.localhost:3000";
process.env.IN_PUBLIC_URL ??= "http://in.daddyskitchen.localhost:3000";
process.env.BETTER_AUTH_URL ??= "http://localhost:3000";
process.env.DATABASE_URL ??=
  "postgresql://postgres:postgres@localhost:5432/daddys_kitchen_test";
process.env.JWT_ACCESS_SECRET ??= "test-jwt-access-secret";
process.env.BETTER_AUTH_SECRET ??= "test-better-auth-secret-32-characters";
