import { AuthCard } from "@/components/auth/auth-card";

import { LoginForm } from "./login-form";

export default function LoginPage() {
  return (
    <AuthCard
      title="Welcome back"
      description="Sign in to review your commitments and continue the loop."
      footer={{
        label: "New to Relyo?",
        href: "/signup",
        linkText: "Create an account",
      }}
    >
      <LoginForm />
    </AuthCard>
  );
}
