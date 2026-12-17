/** Galat Postgres di balik galat Drizzle: kode SQLSTATE dan nama constraint. */
function pgError(error: unknown) {
  const source = (error as { cause?: unknown } | null)?.cause ?? error;
  return source as { code?: string; constraint?: string } | null;
}

/** true bila `error` adalah pelanggaran unik pada constraint itu. */
export const isUniqueViolation = (error: unknown, constraint: string) => {
  const source = pgError(error);
  return source?.code === "23505" && source.constraint === constraint;
};
