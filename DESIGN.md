# Design

## Overview

Calm, premium booking for Baku: warm ivory, forest green, sans headlines,
one real photograph of the city. No gradients beyond the hero fade, no
dashboard chrome on customer pages.

## Color

Tokens live in `src/app/globals.css`. Ivory `#fbf9f5` background, white
cards, forest `#1c5038` (the logo green) for actions, near-black `#1f2428` text, sage
`#e8f1e9` for availability and selection, sand `#fbecd3` for the business
invitation and pending states, amber `#a86412` for notices.

## Typography

Inter for everything. It covers
Azerbaijani (ə, ğ, ı) and Cyrillic. 24-hour times, prices as `25 AZN`.

## Surfaces and layout

`.surface` cards with a soft border and large radius. Pills for categories
and primary header actions. Phones are designed first: bottom tab bar on
customer pages, touch targets of 40px or more, no sideways scrolling from
320px up, including in Russian.

## Assets

- `public/hero-skyline.jpg`: photo by Zulfugar Karimov on Unsplash
  (Unsplash License), colour-warmed and cropped.
- `public/logo.png` (wordmark, supplied by the owner) and the calendar mark
  cut from it for `public/icon-*.png`, `src/app/icon.png`, `apple-icon.png`.

## Rules carried over

Never invent businesses, ratings, reviews or availability. An empty
directory says so.
