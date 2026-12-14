export default function ComingSoon({ title }) {
  return (
    <div className="card mx-auto mt-10 max-w-lg p-8 text-center">
      <h1 className="text-xl font-extrabold">{title}</h1>
      <p className="mt-2 text-sm text-slate-600">
        This section isn't built yet. Dashboard, Patients, Appointments, Doctors, Departments, Ward &amp; Beds and Pharmacy are live.
      </p>
    </div>
  );
}
