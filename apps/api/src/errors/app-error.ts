export type AppErrorDetails = Array<Record<string, unknown>>;

export class AppError extends Error {
  constructor(
    message: string,
    public readonly code: string,
    public readonly statusCode: number,
    public readonly details?: AppErrorDetails,
    public readonly isOperational = true,
  ) {
    super(message);
    this.name = new.target.name;
  }
}
