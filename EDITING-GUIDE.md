# Editing Division

Division uses three separate files for the parts you will edit most often:

- **HTML** controls the page structure, headings, labels, text and sections.
- **CSS** controls colours, spacing, sizes, layout, hover effects and mobile styling.
- **JavaScript** controls behaviour and live data, such as loading games, search, login and buttons.

## Edit text or add sections

Open the page's HTML file:

- **Homepage:** `index.html` — edit the sections inside `<template id="home-template">`.
- **Player profile:** `profile.html` — edit the profile layout inside `profile-template`.
- **Admin Studio:** `admin.html` — edit section titles, labels, tables and panels inside `admin-template`.
- **Game page:** `game.html` — edit the game information layout inside `game-template`.
- **Settings:** `settings.html` — edit settings labels and sections inside `settings-template`.
- **Login / signup:** `login.html` and `signup.html` — edit the forms inside `auth-template`.

The templates are normal HTML. JavaScript copies the template into the visible page and fills marked areas with live information from Supabase. Keep the section structure and the IDs used by JavaScript when editing those areas.

## Change colours, spacing and sizes

Open `styles.css`. Add or edit CSS rules there. Do not add style attributes to HTML or use JavaScript to set visual styles.

Example:

```css
/* Add space between homepage sections */
.game-rail-section {
  margin-bottom: 24px;
}

/* Make a section fill the available width */
.category-game-section {
  width: 100%;
}
```

## What app.js does

Keep `app.js` for functionality:

- Loading published games and player data
- Search and game filters
- Login, signup and sessions
- Likes, favourites, comments and notifications
- Admin actions and game publishing

If a change is only about appearance, make it in `styles.css`. If it is page text or structure, make it in HTML. Only use JavaScript when the page needs to do something.

## Safe editing rule

Before removing an HTML element or changing an ID, search for that ID in `app.js`. Some IDs connect the visible HTML to working features. Keep them unless the related JavaScript is updated too.
