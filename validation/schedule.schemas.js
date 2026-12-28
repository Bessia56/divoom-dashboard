const yup = require('yup');

const countdownSchema = yup
  .object({
    mode: yup
      .string()
      .oneOf(['new-year', 'custom'], 'Countdown mode is invalid')
      .required('Countdown mode is required'),
    targetAt: yup
      .string()
      .nullable()
      .notRequired()
      .test(
        'valid-date',
        'Countdown target date is invalid',
        (value) => !value || Number.isFinite(Date.parse(value)),
      ),
    startAt: yup
      .string()
      .nullable()
      .notRequired()
      .test(
        'valid-date',
        'Countdown start date is invalid',
        (value) => !value || Number.isFinite(Date.parse(value)),
      ),
    updateEveryMinutes: yup
      .number()
      .integer('Countdown update interval must be an integer')
      .min(1, 'Countdown update interval must be at least 1 minute')
      .max(1440, 'Countdown update interval cannot exceed 1440 minutes')
      .notRequired(),
    template: yup
      .string()
      .max(200, 'Countdown template cannot exceed 200 characters')
      .notRequired(),
    beforeStartText: yup
      .string()
      .max(200, 'Pre-countdown text cannot exceed 200 characters')
      .notRequired(),
    completedText: yup
      .string()
      .max(200, 'Completion text cannot exceed 200 characters')
      .notRequired(),
  })
  .exact('Countdown contains an unsupported parameter')
  .test(
    'start-before-target',
    'Countdown start date must be before target date',
    (value) => {
      if (!value || value.mode === 'new-year') return true;
      return Boolean(
        value.targetAt &&
        value.template?.trim() &&
        value.beforeStartText?.trim() &&
        value.completedText?.trim() &&
        Number.isInteger(value.updateEveryMinutes) &&
        value.updateEveryMinutes >= 1 &&
        value.updateEveryMinutes <= 1440 &&
        (!value.startAt ||
          Date.parse(value.startAt) < Date.parse(value.targetAt)),
      );
    },
  );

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
    countdown: countdownSchema.nullable().notRequired(),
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
