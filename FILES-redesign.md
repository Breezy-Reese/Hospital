# Public site redesign (light, warm, teal)

Copy each file to the same path in your Hospital/ folder, overwriting the old one.

backend/
  models/Doctor.js                    (adds optional photo URL)
  controllers/publicController.js     (adds real open-slot counts + doctor photos)

frontend/
  index.html                          (adds the Figtree font)
  src/index.css                       (adds the light "public-theme" styles)
  src/components/PublicLayout.jsx
  src/pages/PublicHome.jsx
  src/pages/Login.jsx
  src/pages/Register.jsx
  src/pages/resources.jsx             (Doctors form gets a "Photo URL" field)
  src/pages/portal/PortalLayout.jsx
  src/pages/portal/PortalHome.jsx
  src/pages/portal/BookAppointment.jsx
  src/pages/portal/MyAppointments.jsx
  src/pages/portal/Profile.jsx

Optional: put a real photo at frontend/public/images/hero.jpg (landscape, about 1600x1200).
The staff dashboard keeps its dark navy look; only the public site and patient portal changed.
