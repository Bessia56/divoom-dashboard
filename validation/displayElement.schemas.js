const yup = require('yup');

const DISPLAY_WIDTH = 800;
const DISPLAY_HEIGHT = 1280;

const xSchema = yup
  .number()
  .typeError('X must be a number')
  .required('X is required')
  .integer('X must be an integer')
  .min(0, 'X cannot be less than 0')
  .max(DISPLAY_WIDTH - 1, `X cannot exceed ${DISPLAY_WIDTH - 1}`);
  
const ySchema = yup
  .number()
  .typeError('Y must be a number')
  .required('Y is required')
  .integer('Y must be an integer')
  .min(0, 'Y cannot be less than 0')
  .max(DISPLAY_HEIGHT - 1, `Y cannot exceed ${DISPLAY_HEIGHT - 1}`);

const widthSchema = yup
  .number()
  .typeError('Width must be a number')
  .required('Width is required')
  .integer('Width must be an integer')
  .moreThan(0, 'Width must be greater than 0')
  .max(DISPLAY_WIDTH, `Width cannot exceed ${DISPLAY_WIDTH}`);
  
const heightSchema = yup
  .number()
  .typeError('Height must be a number')
  .required('Height is required')
  .integer('Height must be an integer')
  .moreThan(0, 'Height must be greater than 0')
  .max(DISPLAY_HEIGHT, `Height cannot exceed ${DISPLAY_HEIGHT}`);


const alignSchema = yup
  .number()
  .typeError('Align must be a number')
  .oneOf([0, 1, 2], 'Align must be 0, 1 or 2')
  .required('Align is required');

const fontSizeSchema = yup
  .number()
  .typeError('Font size must be a number')
  .required('Font size is required')
  .integer('Font size must be an integer')
  .min(1, 'Font size must be at least 1')
  .max(255, 'Font size cannot exceed 255');

const fontIdSchema = yup
  .number()
  .typeError('Font ID must be a number')
  .required('Font ID is required')
  .integer('Font ID must be an integer')
  .min(0, 'Font ID cannot be less than 0')
  .max(255, 'Font ID cannot exceed 255');

const hexColorSchema = (label) =>
  yup
    .string()
    .strict()
    .matches(/^#[0-9A-Fa-f]{6}$/, `${label} must be a HEX color`)
    .required(`${label} is required`);
    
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

const geometry = {
  x: xSchema,
  y: ySchema,
  width: widthSchema,
  height: heightSchema,
};
const textStyle = {
  ...geometry,
  align: alignSchema,
  fontSize: fontSizeSchema,
  fontId: fontIdSchema,
  fontColor: hexColorSchema('Font color'),
  bgColor: hexColorSchema('Background color'),
};

function withBounds(schema) {
  return schema
    .exact('Element contains an unsupported parameter')
    .test(
      'within-display',
      'Element must fit within the 800×1280 display bounds',
      (value) =>
        !value ||
        value.x === undefined ||
        value.y === undefined ||
        value.width === undefined ||
        value.height === undefined ||
        (value.x + value.width <= DISPLAY_WIDTH &&
          value.y + value.height <= DISPLAY_HEIGHT),
    );
}

const showTextSchema = withBounds(
  yup.object({
    ...textStyle,
    text: yup.string().strict().required('Text is required'),
  }),
);
const showImageSchema = withBounds(
  yup.object({ ...geometry, url: httpUrlSchema('Image URL') }),
);
const showTimeSchema = withBounds(yup.object(textStyle));
const showMdaySchema = withBounds(yup.object(textStyle));
const showMonYearSchema = withBounds(yup.object(textStyle));
const showWeekSchema = withBounds(yup.object(textStyle));
const showTemperatureSchema = withBounds(yup.object(textStyle));
const showWeatherSchema = withBounds(
  yup.object({ ...textStyle, url: httpUrlSchema('Weather URL') }),
);
const showNetDataSchema = withBounds(
  yup.object({
    ...textStyle,
    url: httpUrlSchema('NetData URL'),
    ruleInfo: yup.string().strict().required('Rule info is required'),
    requestTime: yup
      .number()
      .typeError('Request time must be a number')
      .required('Request time is required')
      .integer('Request time must be an integer')
      .min(11, 'Request time must be at least 11 seconds'),
  }),
);

const schemasByType = {
  Text: showTextSchema,
  Image: showImageSchema,
  Time: showTimeSchema,
  Mday: showMdaySchema,
  MonYear: showMonYearSchema,
  Week: showWeekSchema,
  Temperature: showTemperatureSchema,
  Weather: showWeatherSchema,
  NetData: showNetDataSchema,
};

module.exports = { schemasByType };
