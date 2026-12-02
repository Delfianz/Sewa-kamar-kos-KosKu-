export interface ErrorDetail {
  path: string;
  message: string;
}

export class AppError extends Error {
  public readonly statusCode: number;
  public readonly code: string;
  public readonly details: ErrorDetail[];

  constructor(
    statusCode: number,
    code: string,
    message: string,
    details: ErrorDetail[] = [],
  ) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
    Object.setPrototypeOf(this, AppError.prototype);
  }

  static badRequest(message: string, details: ErrorDetail[] = [], code = 'VALIDATION_ERROR') {
    return new AppError(400, code, message, details);
  }

  static unauthorized(message = 'Autentikasi diperlukan', code = 'UNAUTHORIZED') {
    return new AppError(401, code, message);
  }

  static forbidden(message = 'Anda tidak memiliki izin untuk mengakses sumber daya ini', code = 'FORBIDDEN') {
    return new AppError(403, code, message);
  }

  static notFound(message = 'Data tidak ditemukan', code = 'NOT_FOUND') {
    return new AppError(404, code, message);
  }

  static conflict(message: string, code = 'CONFLICT') {
    return new AppError(409, code, message);
  }
}
