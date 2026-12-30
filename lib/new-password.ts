/** A password that is hard to guess and easy to read out: no letters or digits that look alike. */
export function newPassword(): string {
  const letters = "abcdefghjkmnpqrstuvwxyz23456789";
  // 31 letters fit 8 times in 248, so bytes above that are skipped to keep every letter equally likely.
  let made = "";
  while (made.length < 12) for (const byte of crypto.getRandomValues(new Uint8Array(24))) if (byte < 248 && made.length < 12) made += letters[byte % 31];
  return made.replace(/(.{4})(?=.)/g, "$1-");
}
