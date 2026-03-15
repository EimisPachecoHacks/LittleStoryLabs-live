export function SignInPrompt({ theme }) {
  return (
    <div className="mb-6 neu-flat rounded-2xl p-4 bg-white/80 text-center">
      <div className="font-semibold" style={{ color: theme.primaryText }}>
        Sign in to save your Buddy and make stories
      </div>
      <div className="text-sm mt-1" style={{ color: theme.secondaryText }}>
        <a
          href="/account/signin?callbackUrl=/create/character"
          className="underline font-semibold"
          style={{ color: theme.accent }}
        >
          Sign in
        </a>{" "}
        or{" "}
        <a
          href="/account/signup?callbackUrl=/create/character"
          className="underline font-semibold"
          style={{ color: theme.accent }}
        >
          create an account
        </a>
        .
      </div>
    </div>
  );
}
