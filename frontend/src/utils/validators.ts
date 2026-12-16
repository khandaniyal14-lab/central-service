export function isRequired(value: string) {
  return value.trim().length > 0
}

export function isDateMmDdYyyy(value: string) {
  return /^\d{1,2}\/\d{1,2}\/\d{4}$/.test(value)
}
