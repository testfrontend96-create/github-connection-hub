# Admin
- Rich-text article editing (`src/admin/RichBodyEditor.tsx`, pilot slugs in `RICH_BODY_SLUGS`) converts to and from the saved block list in `src/admin/richBody.ts`; the stored format and the public article renderer stay unchanged, so rich-edited and block-edited articles render alike.
- New placeable article pieces are plain block types (`article` card, `newsletter` box, `caption` on `img`) rendered in `src/pages/Article.tsx` and carried through the rich editor as embeds; the "How to start" box stays a paragraph with the `How to start:` prefix, so older articles and the block editor keep working.
- The default subscribe box under the opening paragraph hides when the body holds a `newsletter` block or `detail.hideTeaser` is set, so there is never a duplicate.
