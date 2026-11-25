"use client";

export default function ErrorPage({ reset }) {
  return (
    <main className="mx-auto flex min-h-screen max-w-280 items-center px-4 sm:px-6">
      <div>
        <h1 className="text-lg font-semibold">Something went wrong.</h1>
        <p className="mt-1 text-sm text-[#666666]">
          The notes could not be loaded. Try again.
        </p>
        <button
          type="button"
          onClick={reset}
          className="mt-4 h-9 rounded-md bg-[#2563EB] px-3 text-sm font-semibold text-white focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#2563EB]"
        >
          Try again
        </button>
      </div>
    </main>
  );
}
