# 3-Minute QA Demo Script (record with Loom / OBS / Google Meet)

**0:00-0:25 - Pitch (README open)**
"Hi, I'm <Name>, Fullstack track. My capstone is VitalSync, a role-based healthcare EHR. Clinics lose time to double bookings and scattered records. VitalSync gives doctors and patients one place for scheduling, history, and prescriptions. Stack: React Vite, Express, MongoDB, Socket.IO, Tailwind and Shadcn."
Scroll through: tech stack, then P0/P1/P2 features, then out-of-scope list ("my scope is locked to prevent creep").

**0:25-1:45 - Figma walkthrough**
Open Figma link. Auth -> role toggle. Patient dashboard -> upcoming + Rx. Booking -> live slots (greyed when booked by someone else). Timeline. Switch to doctor: dashboard, patient detail with add note and issue prescription. Show one mobile frame.

**1:45-2:40 - Database architecture**
Show ERD. "5 collections. Doctor and patient profiles are embedded in users, since they are always read together and this keeps me within 5 collections. Slots and appointments are separate with a unique index on doctor+date+time. Booking uses an atomic findOneAndUpdate on status 'available', so two patients can't get the same slot. Records and prescriptions reference both patient and appointment. Deletes are soft."

**2:40-3:00 - Close**
"Sprint 14 is MVP with auth, RBAC, availability and booking. Sprint 15 is lifecycle, timeline, prescriptions and real-time. Sprint 16 is AI summarizer. Sprint 17 is deployment. Thank you."

Tips: speak slowly, stay under 3:00, show your face or a clean screen, upload as Unlisted on YouTube / Drive with link access on.
