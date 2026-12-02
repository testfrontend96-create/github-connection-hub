# Admin
- Rich-text article editing (`src/admin/RichBodyEditor.tsx`, pilot slugs in `RICH_BODY_SLUGS`) converts to and from the saved block list in `src/admin/richBody.ts`; the stored format and the public article renderer stay unchanged, so rich-edited and block-edited articles render alike.
