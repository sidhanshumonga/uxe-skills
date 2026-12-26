// Strings developers read, not users: none of these should be flagged.
export async function save(input: { name?: string }, issue: { message: string }) {
  try {
    await api.save(input);
  } catch (error) {
    log.warn("Couldn't save draft", {
      error: error instanceof Error ? error.message : "Unknown error",
    });
    throw new HttpError({
      statusCode: 422,
      message: "Invalid username",
    });
  }
  invariant(input.name, "selected element is null");
  if (issue.message.endsWith("received undefined")) return "is required";
  if (issue.message === "Something went wrong") return null;
  throw "Runtime error: expected little-endian!";
}

export function Progress({ fraction }: { fraction: number | null }) {
  check(1000, (f) => f !== null && f < 0.2);
  const tone = fraction === null ? "bg-error hover:bg-error border-red-700! text-red-700!" : "secondary";
  return <p className={tone}>Exporting your drawing…</p>;
}

describe("Progress", () => {
  it("should return null when the export failed", () => {
    expect(render(<Progress fraction={null} />)).toBeTruthy();
  });
});
