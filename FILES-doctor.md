# Doctor workspace update (+ dashboard time-sort fix)

Copy each file to the same path in your Hospital/ folder. NEW = create, REPLACE = overwrite.

backend/
  REPLACE  models/User.js
  REPLACE  controllers/authController.js
  REPLACE  controllers/staffController.js
  REPLACE  controllers/dashboardController.js     (fixes AM/PM ordering of today's appointments)
  NEW      controllers/doctorController.js
  NEW      middleware/doctorScope.js
  REPLACE  routes/index.js
  REPLACE  seed.js                                (wipes the database when run; adds doctor@hospital.com)

frontend/src/
  NEW      pages/DoctorHome.jsx
  REPLACE  pages/ResourcePage.jsx
  REPLACE  pages/resources.jsx
  REPLACE  App.jsx

Restart the backend after copying. Existing users keep working. To link a doctor login:
Staff page -> edit (or add) the doctor account -> choose its "Doctor profile". Then sign out and back in.
