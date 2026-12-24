# Medical records update

Copy each file to the same path in your Hospital/ folder. NEW = create, REPLACE = overwrite.

backend/
  NEW      models/Record.js
  REPLACE  controllers/portalController.js
  REPLACE  routes/index.js
  REPLACE  seed.js                (wipes the database when run; adds a demo record for patient@hospital.com)

frontend/src/
  NEW      pages/portal/MyRecords.jsx
  REPLACE  pages/portal/PortalLayout.jsx
  REPLACE  pages/ResourcePage.jsx
  REPLACE  pages/resources.jsx
  REPLACE  components/Layout.jsx
  REPLACE  App.jsx

Restart the backend after copying.
