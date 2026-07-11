import Link from "next/link";

import { Button } from "@/components/ui/button";

const steps = [
  {
    title: "Commit clearly",
    description:
      "Name the action, the reason it matters, and the smallest version that still counts.",
  },
  {
    title: "Record honestly",
    description:
      "Check in before and after so your plan is measured against what actually happened.",
  },
  {
    title: "Learn from patterns",
    description:
      "See where timing, duration, energy, and recovery shape your follow-through.",
  },
];

const insights = [
  "You complete 78% of morning commitments and 41% of evening commitments.",
  "Tasks longer than 60 minutes are delayed more often.",
  "Your recovery time improved from 3.2 days to 1.4 days.",
];

export default function Home() {
  return (
    <main className="min-h-screen overflow-hidden bg-background text-foreground">
      <section className="relative isolate">
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_18%_12%,rgba(44,74,110,0.14),transparent_30rem),radial-gradient(ellipse_at_88%_8%,rgba(90,106,124,0.1),transparent_24rem),linear-gradient(160deg,rgba(255,255,255,0.9),rgba(232,237,243,0.75))]" />
        <div className="absolute inset-0 -z-10 opacity-50 [background-image:radial-gradient(rgba(44,74,110,0.14)_1px,transparent_1px)] [background-size:18px_18px]" />

        <header className="mx-auto flex max-w-7xl items-center justify-between px-6 py-6 sm:px-8">
          <Link
            href="/"
            className="font-display text-2xl font-semibold tracking-tight text-foreground transition-colors hover:text-primary"
          >
            Relyo
          </Link>
          <nav className="flex items-center gap-4 text-sm font-semibold">
            <Link
              href="/login"
              className="text-muted-foreground transition-colors hover:text-foreground"
            >
              Log in
            </Link>
            <Button asChild size="sm">
              <Link href="/signup">Sign up</Link>
            </Button>
          </nav>
        </header>

        <div className="mx-auto flex min-h-[calc(100vh-5rem)] max-w-7xl items-center px-6 py-20 sm:px-8 lg:py-28">
          <div className="max-w-4xl">
            <p className="mb-6 font-display text-4xl font-semibold tracking-tight text-primary sm:text-5xl">
              Relyo
            </p>
            <h1 className="max-w-3xl font-display text-5xl font-semibold tracking-tight text-foreground sm:text-7xl lg:text-8xl">
              Build discipline through better commitments.
            </h1>
            <p className="mt-8 max-w-2xl text-xl leading-8 text-muted-foreground sm:text-2xl sm:leading-9">
              Plan what matters, measure what actually happens, and learn how you
              follow through.
            </p>
            <div className="mt-10 flex flex-col gap-3 sm:flex-row">
              <Button asChild size="lg" className="transition-transform hover:-translate-y-0.5">
                <Link href="/signup">Start with one commitment</Link>
              </Button>
              <Button
                asChild
                size="lg"
                variant="outline"
                className="bg-background/60 backdrop-blur transition-transform hover:-translate-y-0.5"
              >
                <Link href="#how-it-works">See how it works</Link>
              </Button>
            </div>
          </div>
        </div>
      </section>

      <section id="how-it-works" className="px-6 py-24 sm:px-8">
        <div className="mx-auto max-w-7xl">
          <div className="max-w-2xl">
            <p className="text-sm font-semibold uppercase tracking-[0.24em] text-primary">
              How it works
            </p>
            <h2 className="mt-4 text-4xl sm:text-5xl">
              One clear loop for follow-through.
            </h2>
          </div>
          <div className="mt-12 grid gap-5 md:grid-cols-3">
            {steps.map((step, index) => (
              <article
                key={step.title}
                className="rounded-2xl border border-border bg-card/78 p-6 shadow-sm transition duration-300 hover:-translate-y-1 hover:border-primary/35 hover:shadow-md"
              >
                <span className="text-sm font-semibold text-primary">
                  0{index + 1}
                </span>
                <h3 className="mt-5 text-2xl">{step.title}</h3>
                <p className="mt-3 leading-7">{step.description}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="border-y border-border bg-secondary/60 px-6 py-24 sm:px-8">
        <div className="mx-auto max-w-4xl text-center">
          <h2 className="text-4xl sm:text-5xl">Built for the moment after planning.</h2>
          <p className="mt-6 text-xl leading-8">
            Most productivity tools help you organize tasks. Relyo helps you
            understand why you do or do not act on them.
          </p>
        </div>
      </section>

      <section className="px-6 py-24 sm:px-8">
        <div className="mx-auto max-w-7xl">
          <div className="max-w-2xl">
            <p className="text-sm font-semibold uppercase tracking-[0.24em] text-primary">
              Example insights
            </p>
            <h2 className="mt-4 text-4xl sm:text-5xl">
              Calm evidence beats self-judgment.
            </h2>
          </div>
          <div className="mt-12 grid gap-5 lg:grid-cols-3">
            {insights.map((insight) => (
              <article
                key={insight}
                className="rounded-2xl border border-border bg-card p-6 shadow-sm transition-colors duration-300 hover:border-primary/40"
              >
                <p className="text-lg leading-8 text-foreground">{insight}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="px-6 pb-24 sm:px-8">
        <div className="mx-auto max-w-7xl rounded-[2rem] bg-foreground px-6 py-14 text-center shadow-sm sm:px-12">
          <h2 className="text-4xl text-background sm:text-5xl">
            Make one commitment you can measure.
          </h2>
          <p className="mx-auto mt-5 max-w-2xl text-lg leading-8 text-background/72">
            Start small enough to be honest, clear enough to observe, and meaningful
            enough to return to.
          </p>
          <Button asChild size="lg" className="mt-8 bg-primary text-primary-foreground">
            <Link href="/signup">Start with one commitment</Link>
          </Button>
        </div>
      </section>
    </main>
  );
}
