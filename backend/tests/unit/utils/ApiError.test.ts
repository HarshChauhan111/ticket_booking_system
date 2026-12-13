import { ApiError } from "../../../src/utils/ApiError";

describe("ApiError", () => {
  it("creates an error with the correct status code and message", () => {
    const error = new ApiError(404, "Not found");
    expect(error).toBeInstanceOf(Error);
    expect(error).toBeInstanceOf(ApiError);
    expect(error.statusCode).toBe(404);
    expect(error.message).toBe("Not found");
    expect(error.isOperational).toBe(true);
  });

  it("marks non-operational errors correctly", () => {
    const error = new ApiError(500, "DB crashed", false);
    expect(error.isOperational).toBe(false);
  });

  it("factory: badRequest returns 400", () => {
    const error = ApiError.badRequest("Invalid input");
    expect(error.statusCode).toBe(400);
    expect(error.message).toBe("Invalid input");
  });

  it("factory: unauthorized returns 401", () => {
    const error = ApiError.unauthorized();
    expect(error.statusCode).toBe(401);
  });

  it("factory: forbidden returns 403", () => {
    const error = ApiError.forbidden();
    expect(error.statusCode).toBe(403);
  });

  it("factory: notFound returns 404", () => {
    const error = ApiError.notFound("Event not found");
    expect(error.statusCode).toBe(404);
    expect(error.message).toBe("Event not found");
  });

  it("factory: conflict returns 409", () => {
    const error = ApiError.conflict("Email already exists");
    expect(error.statusCode).toBe(409);
  });

  it("factory: internal returns 500 and non-operational", () => {
    const error = ApiError.internal();
    expect(error.statusCode).toBe(500);
    expect(error.isOperational).toBe(false);
  });

  it("preserves the prototype chain for instanceof checks", () => {
    const error = ApiError.notFound();
    expect(error instanceof ApiError).toBe(true);
    expect(error instanceof Error).toBe(true);
  });
});
