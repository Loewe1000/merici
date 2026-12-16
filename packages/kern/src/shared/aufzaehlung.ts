/** „Physik“, „Physik und Musik“, „Physik, Informatik und Musik“ */
export const aufzaehlung = (namen: readonly string[]): string => (namen.length <= 1 ? (namen[0] ?? "") : `${namen.slice(0, -1).join(", ")} und ${namen[namen.length - 1]}`);
