# Built For Study website

Start it from this folder:

```bash
node server.js
```

Then open http://localhost:4321

- **Tutors, subjects, hours, contact details, closed days:** edit `public/js/data.js`, then restart the server.
- **Bookings:** saved in `data/bookings.json`. To cancel one, stop the server, change its `"status"` to `"cancelled"`, and start it again. The time opens up for someone else.
- **Page wording:** edit the `.html` files in `public`.
- **Colours and styling:** the palette is at the top of `public/css/style.css`.

`data/bookings.json` holds families' contact details, so keep it private. It is never served on the website.

To put the site online you need a host that can run Node.js and keeps files between restarts. Set `HOST=0.0.0.0` there, and use HTTPS.
