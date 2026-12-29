import { Link } from "react-router-dom";

export default function NotFound() {
  return (
    <div className="min-h-[65vh] flex flex-col items-center justify-center text-center px-4">
      <h2 className="text-5xl font-extrabold text-[#e31837]">404</h2>
      <p className="text-gray-600 mt-2">Yeh page nahi mila.</p>
      <Link
        to="/"
        className="mt-5 bg-[#1c1c1c] text-white px-5 py-2.5 rounded-lg text-sm font-semibold"
      >
        Back to Menu
      </Link>
    </div>
  );
}