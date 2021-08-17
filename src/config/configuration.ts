export default () => ({
  port: parseInt(process.env.PORT, 10) || 3000,
  databaseMypos: {
    name: 'databaseMypos',
    type: 'mysql',
    host: process.env.DATABASE_MYPOS_HOST,
    port: parseInt(process.env.DATABASE_MYPOS_PORT, 10) || 3306,
    database: process.env.DATABASE_MYPOS_NAME,
    username: process.env.DATABASE_MYPOS_USERNAME,
    password: process.env.DATABASE_MYPOS_PASSWORD,
    // logger:
    //   process.env.NODE_ENV === 'production'
    //     ? process.env.DATABASE_LOGGER === 'true'
    //     : false,
    entities: ['dist/**/*.entity{.ts,.js}'],
    dateStrings: true,
    logging: process.env.NODE_ENV !== 'production',
    // debugger: true,
  },
});
