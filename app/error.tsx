"use client";
export default function Error({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="grid min-h-[60vh] place-items-center px-6 text-center">
      <div>
        <h1 className="text-4xl">Something went wrong</h1>
        <p className="mt-3 text-muted">Please try again. If it keeps happening, contact us and we’ll sort it out.</p>
        <button onClick={reset} className="btn-dark mt-8">Try again</button>
      </div>
    </div>
  );
}
