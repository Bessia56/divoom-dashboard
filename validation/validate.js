const yup = require('yup');

function rejectUnknownFields(schema, value, path = 'Request') {
  if (!value || typeof value !== 'object') return;

  if (schema.type === 'array' && Array.isArray(value)) {
    value.forEach((item, index) =>
      rejectUnknownFields(schema.innerType, item, `${path}[${index}]`),
    );
    return;
  }

  if (schema.type !== 'object' || Array.isArray(value)) return;

  const fields = schema.fields || {};
  const fieldNames = Object.keys(fields);
  if (fieldNames.length === 0) return;

  for (const key of Object.keys(value)) {
    if (!Object.hasOwn(fields, key)) {
      throw new yup.ValidationError(
        `${path} contains unsupported parameter: ${key}`,
      );
    }
    rejectUnknownFields(fields[key], value[key], `${path}.${key}`);
  }
}

async function validate(schema, value) {
  rejectUnknownFields(schema, value);
  return schema.validate(value, {
    abortEarly: false,
    strict: true,
  });
}

module.exports = { validate };
