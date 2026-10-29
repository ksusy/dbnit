export class ApiError extends Error {
  status: number;
  code: string;
  details: { field: string; message: string }[];

  constructor(
    status: number,
    code: string,
    message: string,
    details: { field: string; message: string }[] = [],
  ) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}
