export function formatVersesForCopy(
  verses: { number: number; text: string }[],
  reference: string,
): string {
  const verseLines =
    verses.length === 1
      ? (verses[0]?.text ?? '')
      : verses.map((verse) => `${verse.number} ${verse.text}`).join('\n')
  return `${verseLines}\n\n— ${reference}`
}
