# LearnHub – Course Learning Platform

Static site (HTML, CSS, JavaScript) + Firebase (Auth, Firestore, optional Storage), deployed with GitHub Pages.

## Pages
| Page | URL |
|---|---|
| Home | `/` |
| All courses | `/courses.html` |
| Log in / Sign up | `/login.html` |
| Student dashboard | `/dashboard.html` |
| Course player | `/course.html?id=ID` |
| Admin dashboard | `/Admin/` |
| Manage courses / sections / videos / students | `/Admin/courses.html`, `sections.html`, `lessons.html`, `students.html` |

## Setup (about 10 minutes)

### 1. Firebase Console
1. Create a project (or reuse one) and add a **Web app**. Copy the config.
2. **Authentication > Sign-in method**: enable **Email/Password** and **Google**.
3. **Authentication > Settings > Authorized domains**: add `YOUR-GITHUB-USERNAME.github.io`.
4. **Firestore Database**: create database (production mode).
5. *(Optional, for PDF upload)* **Storage**: enable it. Storage may need the Blaze plan. If you skip it, paste a Google Drive link as the notes link instead.

### 2. Edit three places with your admin Google email
- `js/firebase-config.js` → paste config and set `ADMIN_EMAIL`
- `firestore.rules` → replace `your-email@gmail.com`
- `storage.rules` → replace `your-email@gmail.com`

Then paste `firestore.rules` into **Firestore > Rules > Publish** (and `storage.rules` into **Storage > Rules**).

### 3. Push to GitHub (from the VS Code terminal)
```bash
unzip LearnHub.zip && cd LearnHub
git init
git add .
git commit -m "LearnHub first version"
git branch -M main
git remote add origin https://github.com/YOUR-USERNAME/LearnHub.git
git push -u origin main
```
Create the empty `LearnHub` repo on GitHub first. Then open **Settings > Pages > Source: GitHub Actions**. Every push to `main` deploys automatically.
Site URL: `https://YOUR-USERNAME.github.io/LearnHub/`

### 4. First use
1. Open `/login.html` and log in with the admin Google account → an **Admin** link appears.
2. Courses → New course → Sections → add sections → Videos (single or **Bulk add**: `Title | YouTube link` per line).
3. Publish the course. Students can now enroll.

## How things work
- **Free course**: student enrolls and gets instant access.
- **Paid course**: student sends a request (status *pending*). Collect payment yourself, then approve in **Admin > Students** (or the Overview page).
- **Progress**: students mark lessons complete; the last lesson is remembered ("continue where you stopped").
- **Certificate**: when every lesson is complete, a PNG certificate with the student's name can be downloaded.
- **Free preview**: tick it on a video so anyone can watch it before enrolling.

## Good to know
- Lesson access for paid courses is enforced in the app. Videos are plain YouTube embeds, so use **Unlisted** videos. A determined user could find an unlisted link, so this suits normal course sales but is not DRM.
- There is no payment gateway; payments are handled manually by approval. Razorpay/Stripe can be added later with a small backend.
- Change `CURRENCY` and `PAYMENT_NOTE` in `js/firebase-config.js`.
