// Utilidades para generar datos mock realistas

export function generateId() {
  return Math.random().toString(36).substr(2, 8);
}

export function randomFromArray(array) {
  return array[Math.floor(Math.random() * array.length)];
}

export function randomBetween(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

export function randomDate(start, end) {
  const startDate = new Date(start);
  const endDate = new Date(end);
  const randomTime = startDate.getTime() + Math.random() * (endDate.getTime() - startDate.getTime());
  return new Date(randomTime);
}

export function formatDate(date) {
  return date.toISOString().split('T')[0];
}

export function formatDateTime(date) {
  return date.toISOString();
}

export function generatePhoneNumber() {
  const prefixes = ['300', '310', '315', '320', '322'];
  const prefix = randomFromArray(prefixes);
  const number = Math.random().toString().substr(2, 7);
  return prefix + number;
}

export function generateEmail(name) {
  const domains = ['gmail.com', 'hotmail.com', 'yahoo.com', 'correo.com', 'empresa.com'];
  const cleanName = name.toLowerCase()
    .replace(/[^a-z\s]/g, '')
    .replace(/\s+/g, '.');
  const domain = randomFromArray(domains);
  return `${cleanName}@${domain}`;
}

export function generateDocument(type) {
  if (type === 'NIT') {
    return `900${randomBetween(100000, 999999)}-${randomBetween(1, 9)}`;
  } else {
    return randomBetween(10000000, 99999999).toString();
  }
}
