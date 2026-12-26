# Doctor link diagnosis

Copy each file to the same path in your Hospital/ folder.

backend/check-doctor-link.js                 NEW   (run it, see below)
backend/controllers/doctorController.js      REPLACE   (clearer message if the linked profile was deleted)
frontend/src/pages/DoctorHome.jsx            REPLACE

Run, from the backend folder:
  node check-doctor-link.js the-doctor-login-email@example.com
It prints what is wrong and what to do. To link the account straight away:
  node check-doctor-link.js the-doctor-login-email@example.com <doctorProfileId>
