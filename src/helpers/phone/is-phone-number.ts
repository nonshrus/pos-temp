export const isPhoneNumber = (phoneNumber: string) => {
  const numbersOnly = /^[0-9]+$/;
  const match = phoneNumber.match(numbersOnly);
  if (!match) return false;
  return phoneNumber.length === 9 || phoneNumber.length === 10;
};
