# Styles
- Size episode card picture frames with a percentage spacer, not `aspect-ratio`; WebKit miscalculates it under negative margins.
- Scope mobile search visibility to article/episode `.art-top` and the Biohackers directory, so other pages and desktop keep search.
- Keep the mobile article/episode header spacer equal to the PageHead pull-up distance, so its dark band starts at the viewport top.
- Hide the episode header's season/episode tag only on phones and use full-width, natural title wrapping rather than balanced lines, preserving desktop metadata.
- Keep mobile episode dates immediately before the description, use a compact single row of listening links with Podcasts as the Apple label, and tighten the credit-to-cover gap without changing desktop.
