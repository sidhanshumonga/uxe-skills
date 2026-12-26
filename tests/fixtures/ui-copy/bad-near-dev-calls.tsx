// User-facing copy right next to developer-facing calls must still be flagged.
export async function save(input: object) {
  try {
    await api.save(input);
  } catch (error) {
    log.warn("Save failed", {
      error: error instanceof Error ? error.message : "Unknown error",
    });
    toast.error("Something went wrong");
  }
}

export const schema = z.object({ email: z.string().email({ message: "Invalid email" }) });
