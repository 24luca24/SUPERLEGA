export const MAX_GALLERY_BYTES = 1024 * 1024;
export const GALLERY_TITLE_LIMIT = 100;
export const GALLERY_DESCRIPTION_LIMIT = 1000;

export function galleryText(title: unknown, description: unknown) {
  if (typeof title !== "string" || typeof description !== "string") throw new Error("Inserisci titolo e descrizione.");
  const cleanTitle = title.trim(), cleanDescription = description.trim();
  if (!cleanTitle || cleanTitle.length > GALLERY_TITLE_LIMIT || !cleanDescription || cleanDescription.length > GALLERY_DESCRIPTION_LIMIT) {
    throw new Error("Inserisci un titolo di massimo 100 caratteri e una descrizione di massimo 1000 caratteri.");
  }
  return {title:cleanTitle,description:cleanDescription};
}
