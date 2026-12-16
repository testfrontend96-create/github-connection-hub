# Styles
- Size episode card picture frames with a percentage spacer, not `aspect-ratio`; WebKit miscalculates it under negative margins.
- Scope mobile search visibility to article/episode `.art-top` and the Biohackers directory, so other pages and desktop keep search.
- Keep the mobile article/episode header spacer equal to the PageHead pull-up distance, so its dark band starts at the viewport top.
- Hide the episode header's season/episode tag only on phones and make its title fill the content width, preserving desktop metadata.
