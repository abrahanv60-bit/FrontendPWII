export interface ProblemDetails {
  type?: string;
  title?: string;
  status?: number;
  detail?: string;
  instance?: string;
  mensaje?: string;
  traceId?: string;
  errors?: Record<string, string[]>;
}

export interface PaginatedResult<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export class ApiError extends Error {
  readonly status: number;
  readonly title?: string;
  readonly fieldErrors?: Record<string, string[]>;
  readonly traceId?: string;

  constructor(
    message: string,
    status: number,
    options?: {
      title?: string;
      fieldErrors?: Record<string, string[]>;
      traceId?: string;
    },
  ) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.title = options?.title;
    this.fieldErrors = options?.fieldErrors;
    this.traceId = options?.traceId;
  }
}
