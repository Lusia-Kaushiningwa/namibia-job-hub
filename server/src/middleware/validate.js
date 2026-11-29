// validate(schema) parses req.body with a Zod schema. On success req.body is
// replaced by the cleaned/typed data; on failure the error handler returns a 400.
export const validate = (schema) => (req, res, next) => {
  req.body = schema.parse(req.body ?? {});
  next();
};
