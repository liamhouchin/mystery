/** "Library" reads as "the Library". Numbered places like "Compartment 7" stay as they are. */
export const the = (room: string) => (/\d/.test(room) ? room : `the ${room}`);
