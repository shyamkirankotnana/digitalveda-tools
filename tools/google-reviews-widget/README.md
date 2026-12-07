# Google Reviews Widget

Static tool at https://digitalveda.in/tools/google-reviews-widget/.

Turns a Google Takeout `reviews.json` (or the whole Takeout zip) into one copy-paste snippet that shows every
Google Business Profile review on any HTML, CSS or JS website. The Places API only returns 5 reviews; Takeout
gives the profile owner all of them, free.

- Layouts: grid, list, or carousel with optional auto-play (2 to 30 seconds per slide, pauses on hover, focus,
  touch and off screen, Pause button, off for reduced motion).
- Choose which parts show (heading, average, avatar, photos, name, date, stars, owner replies, arrows, credit)
  and tick or untick single reviews.
- The snippet holds pre-rendered HTML (crawlable review text), scoped CSS and a small script. No review schema:
  Google shows no stars for self-serving LocalBusiness reviews.
- `sample-reviews.json` is fictional test data in the Takeout format. While it shows, the Copy button stays off.
- Everything runs in the browser. JSZip 3.10.1 from cdnjs reads zip files.
