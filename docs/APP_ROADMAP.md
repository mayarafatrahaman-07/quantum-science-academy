# QSA app roadmap

A plan. What students can use today is marked "Works now" in the last section. The new login is being built in `accounts/`, on the academy's computer only. How far it is: `accounts/README.md`.
Checked against the code of version 15 on 29 December 2026. Login, database and costs were corrected on 30 December 2026.

## The idea in one line

**A student belongs to a batch, and the batch decides what opens.** A student in the NEET UG batch sees NEET lessons, notes, tests and timetable. JEE and WB Board stay locked. When the batch ends, its access ends.

## Fix this before anyone signs in

The old login drafts in the code are not safe to open to students:

1. A student's role ("student" or "admin") is saved in that student's own record, and the student's own browser writes it. Only the Firebase rules could stop someone from writing "admin" there.
2. Those rules are not in this project, so they could not be checked.
3. Anyone can create an account. There is no approval step.

Step 1 replaces all three. It is built in `accounts/` with Cloudflare's database instead of Firebase, and it is not online yet. The old Firebase project still exists, so keep its sign-up switched off in the Firebase console and lock its database. The text to paste is in `docs/DEPLOY.md`, section 4.

## How the pieces fit

| Thing | What it holds | Who may change it |
|---|---|---|
| Student | Name, email, class, a parent's phone number, status: waiting, approved or blocked | The student: name and class. The academy: status |
| Batch | Name, class, exam, subjects, timetable, teachers, first and last day | Owner |
| Enrolment | One student in one batch, start date, end date, who approved it | Owner |
| Content | A lesson, note, test or video, with the list of batches that may open it, or "free" | Owner, and teachers for their own batches |
| Attendance, marks, doubts | Always one student in one batch | Teachers of that batch. A student can ask a doubt and read their own marks |
| Log | Who approved, changed or removed what, and when | Written by the server. Nobody can edit it |

## How a student gets in

1. The student taps **Continue with Google**. This is the only way to sign in, so there are no passwords to forget or steal.
2. The student gives name, class and a parent's phone number. Nothing more.
3. The app says "Waiting for approval" and shows the free area.
4. The academy checks the student, approves, and picks the batch and the dates.
5. The batch opens. On the last day it closes by itself.

A student without a Google account can make one at the centre's desk with help. A login code by SMS can come later if many students need it. Each SMS costs money.

## Who can do what

| | Owner | Teacher | Student |
|---|---|---|---|
| Approve students, make batches, set dates | Yes | No | No |
| Add notes and tests | All batches | Own batches | No |
| Attendance, marks, answer doubts | All batches | Own batches | Read their own |
| See a parent's phone number | Yes | Own batches, if the owner allows it | Their own |
| Give someone a role | Yes, through the server only | No | No |

## How the lock really works

Hiding a button is not a lock. For every lesson, note, test and AI request the **server** asks four questions: signed in? approved? in a batch that has this item? between the start and end dates? One "no" means no.

- Roles are set by a server program, never by a page. A student's browser can never write a role, a status, an end date or a mark.
- The server refuses everything by default and opens one thing at a time. No page talks to the database itself.
- Every rule gets a test on this PC (`node accounts/test.mjs`), including tests that try to break in. No real student data goes in before all of them pass.
- Notes and videos are not public files. The server gives a link that stops working after a few minutes.
- Quantum AI gets a daily limit for each student, not only for each connection.

## One centre and the app together

These are the things a student at the centre really uses, and a big app cannot do them for you:

- Attendance, with a message to the parent when a student is absent
- This week's timetable
- A doubt sent to the teacher, with a photo
- Marks of tests written at the centre
- Notes, and later a recording, for a class the student missed

## Build order

Each step is finished and tested before the next one starts.

| Step | What | Done when |
|---|---|---|
| 0 | **Website.** New design, then a domain and hosting. Nothing goes online until you say yes. | The site is live and the callback form reaches the academy |
| 1 | **Login and admin panel.** Google sign-in, waiting list, approval, the three roles, the log. Built on 30 December 2026, not online yet. | A stranger who signs in sees only the free area, and every break-in test fails |
| 2 | **Batches and access.** Make a batch, put students in it, set dates. | A NEET student cannot open JEE content, not even with a copied link |
| 3 | **Notes, tests and doubts in batches.** The practice pages of today join in, and saved work moves into the account. | A student changes phone and still sees all progress |
| 4 | **Attendance, timetable and parent messages.** | A teacher marks a class in under a minute |
| 5 | **Payments.** | A paid student gets access without a phone call, and a refund closes it |
| 6 | **Recorded classes, then live classes.** | A recording plays well on a slow connection |
| 7 | **Google Play.** It can wrap this same web app. | The store's review is passed |

**Left out on purpose:** store, coins and rewards, student community, several centres. They cost a lot of work and care, and none of them helps a student at one centre study better.

**Small wins that need no server** and fit between the steps: tag mistakes by type, spaced revision for flashcards, continue where you left off, average per subject.

## Payments: a suggestion, not decided yet

Start by hand. The student pays by UPI or cash, the owner marks it as paid and sets the end date. That costs nothing and works for one centre. Add a payment gateway when marking by hand takes too long.

Check Google's rules again before the Play Store step. Its [payments policy](https://support.google.com/googleplay/android-developer/answer/9858738) says that education subscriptions sold inside an app must use Google's billing, and that an app may not send people elsewhere to pay, apart from a few exceptions. Physical services are treated differently, but the policy does not mention coaching at a centre. In India you can [offer another payment system as well](https://support.google.com/googleplay/android-developer/answer/13306652?hl=en), with a 4% lower fee for those payments. The simplest safe start is an app with no buy button and no payment link: students join at the centre, and the app only opens what they already have.

## Rules a coaching centre in India should know

This is a summary, not legal advice.

- **Advertising.** The [coaching advertisement guidelines of 13 November 2024](https://taxguru.in/corporate-law/guidelines-misleading-ads-coaching-sector.html) forbid false claims about results, faculty, fees or courses, promises of selection or good ranks, and false hurry such as "last seats". A successful student's name or photo needs written consent given **after** the result, and must show the rank, the course, its length and whether it was paid. The guidelines define a coaching centre as one with more than 50 students, but the bans are written for anyone who coaches.
- **Children's data.** Most Class XI and XII students are under 18. India's data protection rules were [notified on 13 November 2025](https://www.scconline.com/blog/post/2025/11/14/meity-notified-digital-personal-data-protection-rules-2025/). Most duties, including a parent's consent that can be checked, are reported to start on 13 May 2027. Build the consent step into login from the first day, and publish a short privacy page before collecting any names.
- **Coaching centres.** The Ministry of Education's guidelines of January 2024 are [reported](https://www.editorji.com/india-news/new-guidelines-prohibit-intake-of-students-below-16-years-at-coaching-centres-1705581276016) to ask for students of 16 or older (after the secondary exam), graduate tutors, a fair refund within 10 days, and a website that shows tutors' qualifications, courses, duration, fees and refund rules. The ministry's own document could not be opened during this check. Ask locally whether West Bengal applies them.

## What it may cost

| Item | Start | Later |
|---|---|---|
| Domain | The one thing to buy | Renewed every year |
| Website hosting | A free plan is enough, see `docs/DEPLOY.md` | |
| Google sign-in | Free | |
| Login server and database | Cloudflare's free plan, each day: [100,000 requests](https://developers.cloudflare.com/pages/functions/pricing/), and in the database [5 million rows read and 100,000 written](https://developers.cloudflare.com/d1/platform/pricing/). 5 GB of storage | The paid plan, from $5 a month |
| Quantum AI | Depends on the key you choose | Grows with use, so the daily limit matters |

100,000 requests a day is 50 for each of 2,000 students. Two rules keep the app inside that:

- Only addresses under `/api/` may go through the login server. Once a server is added, Cloudflare sends [every request](https://developers.cloudflare.com/pages/functions/routing/) through it, pictures too, unless a file `_routes.json` says otherwise. Eight pages opened on a phone send 233 requests, so without that file about 430 such visits would use up the day.
- Each screen reads one small summary per student and per batch, not long lists.

When a daily limit is reached, signing in stops until 05:30 in the morning, India time. Nothing that was saved is lost.

## Decisions still open

- Fees, batch names, dates and faculty details, confirmed by the academy
- Payments: by hand first, or a gateway from the start
- Whether a tick is enough proof of a parent's consent for Quantum AI, see `docs/DEPLOY.md` section 2
- Who gets the owner role, and who the first teachers are
- The wording of the parent's consent

## What exists today

- **Works now**: a student can use it today. Results are saved in that student's browser, on that device only.
- **Partly works**: a real part exists. The note says what is missing.
- **Needs a backend**: it needs a server with accounts and a database. The first part is built in `accounts/`, and nothing of it is online yet.
- **Not started**: nothing exists yet, but it can be built without a server.

Three facts behind the marks:

1. The practice bank has **150 questions**: 25 each in Physics, Chemistry, Mathematics, Biology, English and Bengali. 64 are easy, 71 are medium and 15 are hard. 126 were written in December 2026 and solved twice, but no teacher has reviewed them. The first 24 have no checked source, and no question is a previous-year question.
2. Quantum AI is built, and so is its server route. It answers only after the academy chooses a provider that allows students under 18, adds its own key and puts the site on a host that runs the server.
3. Nothing syncs. If a student changes phone or clears the browser, the saved work is gone.

### Quantum AI

| Feature | Status | What exists, what is missing |
|---|---|---|
| Ask anything | Partly works | Page and server route are ready. Needs the AI key and a host. |
| Photo doubts | Partly works | A PNG, JPEG or WebP photo is sent with the question. Needs the AI key. |
| Step-by-step solving | Partly works | The server asks for steps, formulas and units. Needs the AI key. |
| Follow-up questions | Partly works | The last 8 messages go along with each question. Nothing is kept after the page closes. |
| Question and quiz generator | Partly works | One button asks for a five-question quiz. The quiz is text; it does not open in the test screen. |
| Explain my mistake | Partly works | A student can paste a question and ask. It does not read the mistake list yet. |
| Explain at my level | Partly works | Works if the student asks for it in words. No level setting. |
| Revision notes | Partly works | Works if asked in words. Notes are not saved to Study Studio. |
| Topic-wise tutoring | Needs a backend | Needs saved progress per topic. |
| Answers from a chosen source | Needs a backend | Needs a library of approved books and notes on the server. |
| Quantum Teach mode | Needs a backend | Needs lesson plans and saved progress. |

### Practice

| Feature | Status | What exists, what is missing |
|---|---|---|
| By subject and topic | Works now | 6 subjects, 150 questions. |
| By chapter | Partly works | The questions have topics but no checked chapter. |
| NCERT-based | Partly works | Nobody has checked the questions against NCERT yet. |
| Verified previous-year questions | Needs a backend | Needs real papers with source and year, permission to use them, and a place to manage them. |
| Easy, medium and difficult | Works now | 64 easy, 71 medium and 15 hard questions. The levels were set by judgement, not from student results. |
| Timed | Works now | Submits by itself when the time is up. |
| Custom sets | Works now | Subject, topic, level, marking and time can be chosen. A set can use every matching question. |
| Wrong questions kept separately | Works now | "Retry my mistakes" on the practice page. |

### Mistakes

| Feature | Status | What exists, what is missing |
|---|---|---|
| Saved automatically | Works now | Saved after each test, removed once answered correctly. |
| Used for revision | Works now | "Retry my mistakes" starts a set from them. |
| Linked to the chapter | Partly works | Linked to subject and topic. |
| Sorted by type (concept, calculation, misread, formula) | Not started | The student could tag each mistake after a test. |

### Revision

| Feature | Status | What exists, what is missing |
|---|---|---|
| Flashcards | Works now | Students write their own in Study Studio. |
| Daily target | Works now | A daily focus goal in minutes. |
| Chapter and formula checklists | Partly works | The Formula Vault has 25 formulas with hide, reveal and a 60-second drill. No tick lists. |
| Weekly topics | Partly works | Tasks can be planned by date. No week view. |
| Spaced revision | Not started | Can be added to the flashcards. |

### Tests

| Feature | Status | What exists, what is missing |
|---|---|---|
| Exam mode: timer, question palette, mark for review, negative marking, auto-submit | Works now | NEET, JEE Main and custom marking. |
| History and result analysis | Works now | Every answer is explained, after each question or at the end of the test. Up to 200 attempts are kept. |
| Subject and custom tests | Works now | 25 questions for each subject. Full-length mock papers need a much larger bank. |
| Chapter and full-syllabus tests | Needs a backend | Needs a large, checked question bank. |

### Written answers

| Feature | Status | What exists, what is missing |
|---|---|---|
| Practice paper to print | Works now | The WB Board Class XI page builds a sheet with space for answers. |
| Typed answers or uploaded sheets | Needs a backend | |
| Marks per question, marking scheme, teacher comments, final marks, re-evaluation | Needs a backend | Needs teacher accounts. |
| AI feedback and a model answer | Needs a backend | It may suggest. A teacher always sets the final mark. |

### Progress

| Feature | Status | What exists, what is missing |
|---|---|---|
| Dashboard | Partly works | Attempts, average, best score, streak and XP, on one device. |
| Recent activity | Works now | The latest attempts. The streak is shown as an atom: each study day in a row adds one electron. |
| Overall accuracy | Works now | Average and best score. |
| Subject and chapter accuracy | Partly works | Each attempt shows its subject. No average per subject or chapter. |
| Several indicators instead of one score | Partly works | Score, streak and focus time. |
| Continue where you left off | Partly works | A practice test that was left can be continued on the same device. |
| Course progress | Needs a backend | Needs real course lessons. |
| Exam readiness report | Needs a backend | Needs many more questions and results. Until then it would be a guess. |

### Study Studio

| Feature | Status | What exists, what is missing |
|---|---|---|
| Pomodoro timer and study sessions | Works now | |
| Daily planner, notes and goals | Works now | |
| Revision tracker | Partly works | Tasks can be ticked off. No view of what is due. |

### Library

| Feature | Status | What exists, what is missing |
|---|---|---|
| Formula sheets | Works now | 25 formulas. |
| Saved questions | Works now | |
| Offline access | Works now | Pages and study tools open without internet after the first visit. The installed app also keeps its pictures. Lessons and notes to download need a backend. |
| Question banks | Partly works | 150 questions, waiting for a teacher's review. |
| Books, chapter PDFs, short notes, DPPs, diagrams | Needs a backend | Needs files the academy owns or may share. |
| Bookmarks and recently viewed | Needs a backend | Only useful once there is a library. |
| Material scanner | Needs a backend | |

### Courses and payments

| Feature | Status | What exists, what is missing |
|---|---|---|
| Subject navigation | Partly works | The Course Navigator filters by programme and subject. It has no lessons inside. |
| My courses, batches and academic sessions | Needs a backend | |
| Batches, each with its own locked content | Needs a backend | Step 2 of the plan. A NEET batch opens NEET only. JEE and WB Board stay locked. |
| Start and end dates for access | Needs a backend | Step 2. Decided on the server, never in the app. Coupons and offers are left out for now. |

### Communication

| Feature | Status |
|---|---|
| Announcements, smart notifications, upcoming tests and assignments | Needs a backend |
| Doubt history | Needs a backend |
| Competitions | Left out for now |

### Admin and security

| Feature | Status | What exists, what is missing |
|---|---|---|
| Sign-in | Switched off | The page says "opens soon" since 30 December 2026. The older one used Firebase with email and password. The new one, Google sign-in with the academy's approval, is built in `accounts/`. What it needs before it goes online: `accounts/README.md`. |
| One dashboard for courses, content, tests, users, payments and marking | Needs a backend | The panel in `accounts/` approves people and gives roles, on this computer only. Old drafts of the rest are in the project and are not connected. |
| Roles, paid access checked on the server, backups | Needs a backend | Roles are built in `accounts/`. |

### Look

| Feature | Status | What exists, what is missing |
|---|---|---|
| Study app home | Works now | The student picks WB Board, JEE or NEET and sees those subjects first. Each subject has its own page. |
| Live Quantum AI visual | Taken out | The academy wants this page simple (30 December 2026): one chat and no picture. |
| 3D "universe" dashboard | Not started | Keep it to one screen. Phones must stay fast. |
| Guided Quantum Learning Path | Needs a backend | Needs real lessons and saved progress. |

### Platforms

| Platform | Status | What exists, what is missing |
|---|---|---|
| Web | Works now | |
| Android | Works now | Installs from Chrome as a web app. Not on Google Play yet; the texts and pictures for it are in `store/google-play/`. |
| iPhone | Partly works | Installs from Safari with Add to Home Screen. Never tried on a real iPhone. |
| Windows and Mac | Works now | Installs from Chrome or Edge. No separate installer, and none is needed. |
