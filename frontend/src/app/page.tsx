import Link from "next/link";

export default function Home() {
  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center gap-4 p-6">
      <h1 className="text-3xl font-bold text-green-800">Agri-Connect</h1>
      <p className="text-gray-600">Connecting farmers, buyers and agrovets.</p>
      <div className="flex gap-3">
        <Link href="/login" className="rounded-md bg-green-700 px-4 py-2 text-sm font-medium text-white">Log in</Link>
        <Link href="/register" className="rounded-md border border-gray-300 px-4 py-2 text-sm font-medium">Create account</Link>
      </div>
    </main>
  );
}
