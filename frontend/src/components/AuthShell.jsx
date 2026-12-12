import Logo from './Logo';

/**
 * Frame for the login and register pages: the form sits on an admission
 * ticket, with the brand printed on its stub.
 */
export default function AuthShell({ title, subtitle, children, footer }) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-ink px-4 py-10">
      <div className="w-full max-w-md">
        <div className="rounded-t-2xl bg-marigold px-6 py-5 text-ink">
          <Logo />
        </div>
        <div className="h-2 bg-card perforation-h" aria-hidden="true" />
        <div className="rounded-b-2xl bg-card px-6 pt-4 pb-8 sm:px-8">
          <h1 className="text-3xl font-extrabold">{title}</h1>
          <p className="mt-1 text-ink-soft">{subtitle}</p>
          <div className="mt-6">{children}</div>
          <div className="mt-6 text-sm text-ink-soft">{footer}</div>
        </div>
      </div>
    </main>
  );
}
