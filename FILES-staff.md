# Staff accounts update

Copy each file to the same path in your Hospital/ folder. NEW = create, REPLACE = overwrite.

backend/
  REPLACE  models/User.js                    (adds the "active" flag)
  REPLACE  middleware/auth.js                (blocks disabled accounts)
  REPLACE  controllers/authController.js     (login refuses disabled accounts)
  NEW      controllers/staffController.js
  REPLACE  routes/index.js

frontend/src/
  REPLACE  pages/ResourcePage.jsx
  REPLACE  pages/resources.jsx
  REPLACE  pages/ComingSoon.jsx
  REPLACE  components/Layout.jsx
  REPLACE  App.jsx

Restart the backend after copying. No reseed needed.
