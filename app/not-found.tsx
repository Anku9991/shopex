import Link from "next/link";
export default function NotFound() {
  return (
    <div className="grid min-h-[70vh] place-items-center bg-blush px-6 text-center">
      <div>
        <div className="font-script text-[120px] leading-none text-gold">Oops</div>
        <h1 className="mt-2 text-4xl">We couldn’t find that page</h1>
        <p className="mt-3 text-ink/75">It may have moved, or the product is no longer available.</p>
        <Link href="/" className="btn-dark mt-8">Back to Shopex</Link>
      </div>
    </div>
  );
}
