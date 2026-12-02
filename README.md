# Mohammed Syed Riyan — Personal Website (User & Admin Panels)

Clean, responsive, zero-dependency personal website with two separate panels:

1. **User Panel (`index.html`)** — Public portfolio & profile website that visitors see.
2. **Admin Panel (`admin.html`)** — Management dashboard to edit profile details, photo, about paragraphs, skills, certifications, experience, education, projects, theme/accent colors, section visibility/titles, announcement banner, login credentials, and view visitor messages.

## Admin Panel Login

- **Gmail / Email**: `syedriyan@gmail.com` (or username `syedriyan`)
- **Password**: `Syedriyan@jnnce`
- You can change the **Username**, **Gmail**, and **Password** anytime inside the Admin Panel under **Security & Backup -> Admin Login Credentials**.

## Quick Ways to Open

1. **Recommended (Auto-saves changes directly to `data.js`)**:
   Double-click `Start Local Server.bat` (or run `node server.js`), then open:
   - User Panel: `http://127.0.0.1:3000/`
   - Admin Panel: `http://127.0.0.1:3000/admin`
2. **Direct browser open (no server required)**:
   - Double-click `Open Website.bat` (or `index.html`) for the **User Panel**.
   - Double-click `Open Admin Panel.bat` (or `admin.html`) for the **Admin Panel**.
   - Changes sync live across tabs via `localStorage` + `BroadcastChannel`, and you can also click **Save / Download `data.js`** inside **Security & Backup** to write permanently to disk.

## Files

- `index.html` / `app.js` / `styles.css` — **User Panel**
- `admin.html` / `admin.js` / `admin.css` — **Admin Panel**
- `store.js` — Shared live-sync storage layer (`server.js` API + `localStorage` + `BroadcastChannel`)
- `data.js` — Site configuration & defaults
- `server.js` — Optional zero-dependency Node.js local server that persists Admin Panel edits straight to `data.js` and stores visitor messages in `messages.json`
- `Open Website.bat` / `Open Admin Panel.bat` / `Start Local Server.bat` — Windows one-click launchers
- `assets/profile-photo.jpg` — Profile headshot
- `assets/Profile.pdf` — Resume PDF
