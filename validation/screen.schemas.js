const yup = require('yup');

const brightnessSchema = yup
  .number()
  .typeError('Brightness must be a number')
  .required('Brightness is required')
  .min(0, 'Brightness cannot be less than 0')
  .max(100, 'Brightness cannot be greater than 100');

const mirrorModeSchema = yup
  .number()
  .typeError('Mirror mode must be a number')
  .required('Mirror mode is required')
  .oneOf([0, 1], 'Mirror mode must be 0 or 1');

const hourModeSchema = yup
  .number()
  .typeError('Hour mode must be a number')
  .required('Hour mode is required')
  .oneOf([0, 1], 'Hour mode must be 0 or 1');

const longitudeSchema = yup
  .number()
  .typeError('Longitude must be a number')
  .required('Longitude is required')
  .min(-180, 'Longitude must be between -180 and 180')
  .max(180, 'Longitude must be between -180 and 180');

const latitudeSchema = yup
  .number()
  .typeError('Latitude must be a number')
  .required('Latitude is required')
  .min(-90, 'Latitude must be between -90 and 90')
  .max(90, 'Latitude must be between -90 and 90');

const brightnessBodySchema = yup
  .object({ brightness: brightnessSchema })
  .exact('Request contains an unsupported parameter')
  .required();
const mirrorModeBodySchema = yup
  .object({ mode: mirrorModeSchema })
  .exact('Request contains an unsupported parameter')
  .required();
const hourModeBodySchema = yup
  .object({ mode: hourModeSchema })
  .exact('Request contains an unsupported parameter')
  .required();
const weatherLocationBodySchema = yup
  .object({ longitude: longitudeSchema, latitude: latitudeSchema })
  .exact('Request contains an unsupported parameter')
  .required();

module.exports = {
  brightnessBodySchema,
  mirrorModeBodySchema,
  hourModeBodySchema,
  weatherLocationBodySchema,
};
