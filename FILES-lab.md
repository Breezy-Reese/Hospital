# Lab reports update

Copy each file to the same path in your Hospital/ folder. NEW = create, REPLACE = overwrite.

backend/
  NEW      models/LabReport.js
  REPLACE  controllers/portalController.js
  REPLACE  routes/index.js
  REPLACE  seed.js                (wipes the database when run; adds two demo lab reports)

frontend/src/
  NEW      pages/portal/MyLabResults.jsx
  REPLACE  pages/portal/PortalLayout.jsx
  REPLACE  pages/resources.jsx
  REPLACE  components/Badge.jsx
  REPLACE  components/Layout.jsx
  REPLACE  App.jsx

Restart the backend after copying.
