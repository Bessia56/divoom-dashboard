exports.up = async function (knex) {
  await knex.schema.alterTable('display_schedules', (table) => {
    table.string('applied_window');
  });
};

exports.down = async function (knex) {
  await knex.schema.alterTable('display_schedules', (table) => {
    table.dropColumn('applied_window');
  });
};
