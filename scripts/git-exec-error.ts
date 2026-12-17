export function errorText(error: unknown): string {
  if (!(error instanceof Error)) {
    return "";
  }
  let text = error.message;
  const stderr = Reflect.get(error, "stderr");
  if (typeof stderr === "string") {
    text += stderr;
  }
  return text;
}

export function isNotAGitRepositoryError(error: unknown): boolean {
  return errorText(error).includes("not a git repository");
}