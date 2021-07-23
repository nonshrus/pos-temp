import * as dayjs from 'dayjs';
dayjs.locale('th-TH');

export function getDateBC() {
  return dayjs().format('YYYY-MM-DD');
}

export function getDateDC() {
  const base = 543;
  return dayjs(dayjs().add(base, 'year')).format('YYYY-MM-DD');
}

export default { getDateBC, getDateDC };
