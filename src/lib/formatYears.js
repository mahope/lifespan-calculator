// Round decimal ties consistently for both remaining years and age at death.
export const fmtYears = new Intl.NumberFormat('da-DK', {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
}).format
