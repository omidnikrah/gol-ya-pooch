const CODE_LENGTH = 6;

export const isShortCode = (code: string) =>
  new RegExp(`^\\d{${CODE_LENGTH}}$`).test(code);

/** Keeps digits only, also the ones typed on a Persian or Arabic keyboard. */
export const normalizeCode = (value: string) =>
  value
    .replace(/[۰-۹]/g, (digit) => String(digit.charCodeAt(0) - 0x06f0))
    .replace(/[٠-٩]/g, (digit) => String(digit.charCodeAt(0) - 0x0660))
    .replace(/\D/g, '')
    .slice(0, CODE_LENGTH);
