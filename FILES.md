# Patient portal + public dashboard update

Copy each file to the same path inside your Hospital/ folder (backend/ and frontend/).
REPLACE = overwrite your existing file. NEW = create it (make the folder if needed).

## backend/
REPLACE  .env.example                       (then copy the new HOSPITAL_* lines into your real .env)
REPLACE  models/User.js
REPLACE  models/Patient.js
NEW      utils/slots.js
REPLACE  controllers/authController.js
NEW      controllers/publicController.js
NEW      controllers/portalController.js
REPLACE  routes/index.js
REPLACE  seed.js                            (running it WIPES the database)

## frontend/src/
REPLACE  App.jsx
REPLACE  context/AuthContext.jsx
REPLACE  components/Layout.jsx
NEW      components/PublicLayout.jsx
NEW      utils/dates.js
REPLACE  pages/Login.jsx
NEW      pages/Register.jsx
NEW      pages/PublicHome.jsx
NEW      pages/portal/PortalLayout.jsx
NEW      pages/portal/PortalHome.jsx
NEW      pages/portal/BookAppointment.jsx
NEW      pages/portal/MyAppointments.jsx
NEW      pages/portal/Profile.jsx

Unchanged: server.js, middleware/*, crud.js, dashboardController.js, api.js, Dashboard.jsx,
ResourcePage.jsx, resources.jsx, Badge.jsx, ComingSoon.jsx, all configs.
