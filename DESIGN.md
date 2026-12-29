# Design

## Overview

Calm, premium booking for Baku: warm ivory, forest green, serif headlines,
one real photograph of the city. No gradients beyond the hero fade, no
dashboard chrome on customer pages.

## Color

Tokens live in `src/app/globals.css`. Ivory `#fbf9f5` background, white
cards, forest `#06402f` for actions, near-black `#101a17` text, sage
`#e8f1e9` for availability and selection, sand `#fbecd3` for the business
invitation and pending states, amber `#a86412` for notices.

## Typography

Source Serif 4 for headings, Inter for everything else. Both cover
Azerbaijani (ə, ğ, ı) and Cyrillic. 24-hour times, prices as `25 AZN`.

## Surfaces and layout

`.surface` cards with a soft border and large radius. Pills for categories
and primary header actions. Phones are designed first: bottom tab bar on
customer pages, touch targets of 40px or more, no sideways scrolling from
320px up, including in Russian.

## Assets

- `public/hero-skyline.jpg`: photo by Zulfugar Karimov on Unsplash
  (Unsplash License), colour-warmed and cropped.
- `public/icon-*.png`, `src/app/icon.png`, `apple-icon.png`: calendar mark.

## Rules carried over

Never invent businesses, ratings, reviews or availability. An empty
directory says so.
