const yup = require('yup');

const httpUrlSchema = (label) =>
  yup
    .string()
    .strict()
    .url(`${label} must be a valid URL`)
    .test(
      'http-url',
      `${label} must use HTTP or HTTPS`,
      (value) => !value || /^https?:\/\//i.test(value),
    )
    .required(`${label} is required`);

const layoutCreateBodySchema = yup
  .object({ backgroundUrl: httpUrlSchema('Background URL') })
  .exact('Request contains an unsupported parameter')
  .required('Request body is required');

const layoutElementBodySchema = yup
  .object({
    type: yup
      .string()
      .strict()
      .oneOf(
        [
          'Text',
          'Image',
          'Time',
          'Mday',
          'MonYear',
          'Week',
          'Temperature',
          'Weather',
          'NetData',
        ],
        'Unsupported display element type',
      )
      .required('Element type is required'),
    key: yup
      .string()
      .strict()
      .trim()
      .min(1, 'Element key is required')
      .max(100, 'Element key must be at most 100 characters')
      .required('Element key is required'),
    options: yup
      .object()
      .typeError('Element options must be an object')
      .required('Element options are required'),
  })
  .exact('Request contains an unsupported parameter')
  .required('Request body is required');

const layoutElementUpdateBodySchema = yup
  .object({
    options: yup
      .object()
      .typeError('Element options must be an object')
      .test(
        'non-empty-options',
        'At least one element option is required',
        (options) => !options || Object.keys(options).length > 0,
      )
      .required('Element options are required'),
  })
  .exact('Request contains an unsupported parameter')
  .required('Request body is required');

const customDisplayBodySchema = yup
  .object({
    backgroundUrl: httpUrlSchema('Background URL'),
    elements: yup
      .array()
      .of(layoutElementBodySchema)
      .test('unique-keys', 'Element keys must be unique', (elements) => {
        if (!elements) return true;
        const keys = elements
          .map((element) => element?.key)
          .filter((key) => typeof key === 'string');
        return new Set(keys).size === keys.length;
      })
      .required('Elements are required'),
  })
  .exact('Request contains an unsupported parameter')
  .required('Request body is required');

module.exports = {
  httpUrlSchema,
  layoutCreateBodySchema,
  layoutElementBodySchema,
  layoutElementUpdateBodySchema,
  customDisplayBodySchema,
};
