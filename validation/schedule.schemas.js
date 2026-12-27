const yup = require('yup');

const slotSchema = yup
  .object({
    layoutId: yup
      .string()
      .strict()
      .trim()
      .min(1, 'Layout ID is required')
      .required('Layout ID is required'),
    textElementKey: yup
      .string()
      .strict()
      .trim()
      .min(1, 'Text element key is required')
      .required('Text element key is required'),
  })
  .exact('Slot contains an unsupported parameter')
  .required('Slot is required');

const scheduleBodySchema = yup
  .object({
    slots: yup
      .array()
      .of(slotSchema)
      .min(1, 'At least one slot is required')
      .required('Slots are required'),
    intervalMinutes: yup
      .number()
      .typeError('Interval must be a number')
      .required('Interval is required')
      .integer('Interval must be an integer')
      .min(1, 'Interval must be at least 1 minute')
      .max(1440, 'Interval cannot exceed 1440 minutes'),
    enabled: yup.boolean().typeError('Enabled must be a boolean'),
  })
  .exact('Request contains an unsupported parameter')
  .required('Request body is required');

module.exports = { scheduleBodySchema };
