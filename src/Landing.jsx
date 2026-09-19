import React from "react";
import {
  FlaskConical,
  Calculator,
  Package,
  MapPin,
  Download,
  Check,
  ArrowRight,
} from "lucide-react";

const INK = "#1C2B33";
const TEAL = "#127D77";
const AMBER = "#C97A2E";
const PAPER = "#FAFAF8";
const LINE = "#DEDBD2";

const PRICE = "$6/mo";
const PRICE_ANNUAL = "$48/yr";

const FEATURES = [
  {
    icon: Calculator,
    title: "Reconstitution calculator",
    body: "Enter your vial size, BAC water, and dose — get exact draw units, doses per vial, and days of supply. Works for injectables and capsules.",
  },
  {
    icon: Package,
    title: "Inventory & cost tracking",
    body: "Track every vial or bottle you have on hand, what it costs, and when you'll run out.",
  },
  {
    icon: MapPin,
    title: "Injection site rotation",
    body: "Rotate through default or custom sites and see your rotation history at a glance.",
  },
  {
    icon: Download,
    title: "Dose log & export",
    body: "Log doses as you go, or backdate entries. Export your full history as a CSV to share with a coach or provider.",
  },
];

export default function Landing({ onGetStarted }) {
  return (
    <div
      style={{
        background: PAPER,
        minHeight: "100vh",
        color: INK,
        fontFamily: "ui-sans-serif, system-ui, sans-serif",
      }}
    >
      <header className="px-5 py-5 flex items-center justify-between max-w-4xl mx-auto">
        <div className="flex items-center gap-2">
          <FlaskConical size={22} color={TEAL} strokeWidth={2} />
          <span className="text-lg font-semibold tracking-tight">Flyptide</span>
        </div>
        <button onClick={onGetStarted} className="text-sm font-medium" style={{ color: TEAL }}>
          Sign in
        </button>
      </header>

      <section className="px-5 pt-8 pb-12 max-w-2xl mx-auto text-center">
        <p
          className="text-xs font-medium uppercase tracking-wide mb-3"
          style={{ color: "#8A9299", letterSpacing: "0.04em" }}
        >
          For people already tracking their own protocol
        </p>
        <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight mb-4">
          Know exactly what's in every dose.
        </h1>
        <p className="text-base leading-relaxed mb-8" style={{ color: "#6B7680" }}>
          Flyptide turns reconstitution math, vial inventory, and dose history into one calm,
          private place — instead of sticky notes and phone reminders.
        </p>
        <button
          onClick={onGetStarted}
          className="inline-flex items-center gap-2 px-6 py-3 rounded-xl font-medium text-white text-sm"
          style={{ background: TEAL }}
        >
          Get started free <ArrowRight size={16} />
        </button>
        <p className="text-[11px] mt-3" style={{ color: "#B7BEC4" }}>
          No password needed — sign in with an email link.
        </p>
      </section>

      <section className="px-5 pb-12 max-w-2xl mx-auto">
        <div className="rounded-2xl p-6" style={{ background: "white", border: `1px solid ${LINE}` }}>
          <h2 className="text-sm font-semibold mb-2">What Flyptide is — and isn't</h2>
          <p className="text-sm leading-relaxed" style={{ color: "#6B7680" }}>
            Flyptide is a tracking tool, not a source, a clinic, or an advocate for any protocol.
            We don't sell anything and we don't tell you what to take — we help you do the math,
            track your supply, and keep a clear log, so you (and anyone you loop in, like a
            doctor) always know exactly what's going on.
          </p>
        </div>
      </section>

      <section className="px-5 pb-12 max-w-4xl mx-auto">
        <h2 className="text-xl font-semibold text-center mb-8">
          Everything the math needs, in one place
        </h2>
        <div className="grid sm:grid-cols-2 gap-4">
          {FEATURES.map((f) => (
            <div
              key={f.title}
              className="rounded-2xl p-5"
              style={{ background: "white", border: `1px solid ${LINE}` }}
            >
              <f.icon size={20} color={TEAL} className="mb-3" />
              <h3 className="text-sm font-semibold mb-1.5">{f.title}</h3>
              <p className="text-[13px] leading-relaxed" style={{ color: "#6B7680" }}>{f.body}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="px-5 pb-12 max-w-2xl mx-auto">
        <h2 className="text-xl font-semibold text-center mb-8">Simple pricing</h2>
        <div className="grid sm:grid-cols-2 gap-4">
          <div className="rounded-2xl p-6" style={{ background: "white", border: `1px solid ${LINE}` }}>
            <p
              className="text-xs font-medium uppercase tracking-wide mb-1"
              style={{ color: "#8A9299" }}
            >
              Free
            </p>
            <p className="text-2xl font-semibold mb-4">$0</p>
            <ul className="text-[13px] space-y-2">
              <li className="flex items-center gap-2">
                <Check size={14} color={TEAL} /> Full reconstitution calculator
              </li>
              <li className="flex items-center gap-2">
                <Check size={14} color={TEAL} /> Track 1 item at a time
              </li>
              <li className="flex items-center gap-2">
                <Check size={14} color={TEAL} /> Dose log
              </li>
            </ul>
          </div>
          <div className="rounded-2xl p-6" style={{ background: INK, color: "white" }}>
            <p className="text-xs font-medium uppercase tracking-wide mb-1" style={{ color: "#B7BEC4" }}>
              Pro
            </p>
            <p className="text-2xl font-semibold mb-1">{PRICE}</p>
            <p className="text-[11px] mb-4" style={{ color: "#B7BEC4" }}>
              or {PRICE_ANNUAL} · save 33%
            </p>
            <ul className="text-[13px] space-y-2">
              <li className="flex items-center gap-2">
                <Check size={14} color={AMBER} /> Unlimited tracked items
              </li>
              <li className="flex items-center gap-2">
                <Check size={14} color={AMBER} /> Dose reminders
              </li>
              <li className="flex items-center gap-2">
                <Check size={14} color={AMBER} /> CSV export
              </li>
              <li className="flex items-center gap-2">
                <Check size={14} color={AMBER} /> Spend insights
              </li>
            </ul>
          </div>
        </div>
        <div className="text-center mt-8">
          <button
            onClick={onGetStarted}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl font-medium text-white text-sm"
            style={{ background: TEAL }}
          >
            Start free <ArrowRight size={16} />
          </button>
        </div>
      </section>

      <footer
        className="px-5 py-8 max-w-2xl mx-auto text-center"
        style={{ borderTop: `1px solid ${LINE}` }}
      >
        <p className="text-[11px] leading-relaxed mb-4" style={{ color: "#8A9299" }}>
          Flyptide only does the arithmetic on the numbers you enter. It doesn't recommend
          peptides, supplements, doses, or protocols. Confirm your plan with a qualified
          healthcare provider.
        </p>
        <p className="text-[11px]" style={{ color: "#B7BEC4" }}>
          <a href="/terms" className="underline">Terms</a> ·{" "}
          <a href="/privacy" className="underline">Privacy Policy</a>
        </p>
      </footer>
    </div>
  );
}
