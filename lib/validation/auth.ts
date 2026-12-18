export type ValidationResult = { valid: true } | { valid: false; error: string };

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PASSWORD_MIN_LENGTH = 8;
const NICKNAME_MAX_LENGTH = 50;

export function validateEmail(email: string): ValidationResult {
  if (!EMAIL_PATTERN.test(email)) {
    return { valid: false, error: "メールアドレスの形式が正しくありません" };
  }
  return { valid: true };
}

export function validatePassword(password: string): ValidationResult {
  if (password.length < PASSWORD_MIN_LENGTH) {
    return { valid: false, error: "パスワードは8文字以上で入力してください" };
  }
  return { valid: true };
}

export function validateNickname(nickname: string): ValidationResult {
  if (nickname.length > NICKNAME_MAX_LENGTH) {
    return { valid: false, error: "ニックネームは50文字以内で入力してください" };
  }
  return { valid: true };
}
