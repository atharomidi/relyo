import { AuthCard } from "@/components/auth/auth-card";

import { SignupForm } from "./signup-form";

export default function SignupPage() {
  return (
    <AuthCard
      title="Start with one commitment"
      description="Create an account and make the first commitment simple enough to measure."
      footer={{
        label: "Already have an account?",
        href: "/login",
        linkText: "Log in",
      }}
    >
      <SignupForm />
    </AuthCard>
  );
}
