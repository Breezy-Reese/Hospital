# Billing update

Copy each file to the same path in your Hospital/ folder. NEW = create, REPLACE = overwrite.

backend/
  NEW      models/Counter.js
  NEW      models/Invoice.js
  NEW      controllers/billingController.js
  REPLACE  controllers/portalController.js
  REPLACE  routes/index.js
  REPLACE  seed.js                (wipes the database when run; adds two demo invoices)

frontend/src/
  NEW      pages/Billing.jsx
  NEW      pages/portal/MyBills.jsx
  NEW      utils/money.js
  NEW      utils/printInvoice.js
  REPLACE  pages/portal/PortalLayout.jsx
  REPLACE  components/Badge.jsx
  REPLACE  components/Layout.jsx
  REPLACE  App.jsx

Restart the backend after copying.
