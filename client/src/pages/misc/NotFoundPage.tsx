import { Link } from "react-router-dom";

export const NotFoundPage = () => {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-slate-900 text-slate-100">
      <div className="rounded-2xl bg-slate-800 px-8 py-10 text-center shadow-xl">
        <p className="text-sm font-semibold uppercase tracking-widest text-blue-400">404</p>
        <h1 className="mt-4 text-3xl font-bold">Page not found</h1>
        <p className="mt-3 text-sm text-slate-300">
          The requested resource is not available. Return to the dashboard to continue monitoring traffic operations.
        </p>
        <Link
          to="/"
          className="mt-6 inline-flex items-center justify-center rounded-md bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
        >
          Back to dashboard
        </Link>
      </div>
    </div>
  );
};


