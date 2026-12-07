// Formatează un obiect Date -> "DD/MM/YYYY"
export function formatDateToDisplay(date) {
  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const year = date.getFullYear();
  return `${day}/${month}/${year}`;
}

// Convertește din backend ("YYYY-MM-DD") -> afișare ("DD/MM/YYYY")
export function isoToDisplayDate(isoString) {
  if (!isoString) return '';
  const parts = isoString.split('-');
  if (parts.length !== 3) return isoString;
  const [year, month, day] = parts;
  return `${day}/${month}/${year}`;
}

// Validează "DD/MM/YYYY" (inclusiv zile/luni reale) și returnează ISO ("YYYY-MM-DD")
export function validateAndConvertDate(input) {
  const trimmed = input.trim();
  if (!trimmed) {
    return { valid: true, iso: null };
  }

  const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(trimmed);
  if (!match) {
    return { valid: false, error: 'Use format DD/MM/YYYY (e.g. 28/09/2026).' };
  }

  const day = parseInt(match[1], 10);
  const month = parseInt(match[2], 10);
  const year = parseInt(match[3], 10);

  if (month < 1 || month > 12 || year < 1900 || year > 2100) {
    return { valid: false, error: 'Please enter a valid calendar date.' };
  }

  const dateObj = new Date(year, month - 1, day);
  const isRealDate =
    dateObj.getFullYear() === year &&
    dateObj.getMonth() === month - 1 &&
    dateObj.getDate() === day;

  if (!isRealDate) {
    return { valid: false, error: 'This date does not exist in the calendar.' };
  }

  const iso = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  return { valid: true, iso };
}

export function displayDateToDateObj(input) {
  const check = validateAndConvertDate(input);
  if (check.valid && check.iso) {
    const [year, month, day] = check.iso.split('-').map(Number);
    return new Date(year, month - 1, day);
  }
  return new Date();
}