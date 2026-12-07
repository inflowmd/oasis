import type { Metadata } from "next";
import Link from "next/link";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import Breadcrumbs from "@/components/Breadcrumbs";

const TITLE = "Terms of Use | Oasis Vein & Vitality";
const DESCRIPTION =
  "The terms for using the Oasis Vein & Vitality website, including our text messaging program.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/terms-of-use" },
  openGraph: { title: TITLE, description: DESCRIPTION, url: "/terms-of-use" },
  twitter: { title: TITLE, description: DESCRIPTION },
};

// Program contact values as the site footer publishes them. No legal entity
// name is stated in this repo, so the practice's public name is used.
const PRACTICE = "Oasis Vein & Vitality";
const PHONE = "480-720-7044";
const PHONE_TEL = "4807207044";
const ADDRESS = "7659 E. Pinnacle Peak Rd, Suite 110, Scottsdale, AZ 85255";

const h2Style: React.CSSProperties = {
  fontSize: "clamp(22px,2.2vw,28px)",
  fontWeight: 700,
  color: "var(--td)",
  lineHeight: 1.2,
  marginTop: 36,
  marginBottom: 16,
};

const pStyle: React.CSSProperties = { marginBottom: 16 };

export default function TermsOfUsePage() {
  return (
    <>
      <Navbar />

      <section style={{ background: "var(--ow)", padding: "180px 0 100px" }}>
        <div className="mx-sm" style={{ maxWidth: 760, margin: "0 auto" }}>
          <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Terms of Use" }]} />
          <h1
            className="fd"
            style={{
              fontSize: "clamp(32px,3.8vw,52px)",
              fontWeight: 700,
              color: "var(--td)",
              lineHeight: 1.1,
              letterSpacing: "-0.01em",
              marginTop: 24,
              marginBottom: 36,
            }}
          >
            Terms of Use
          </h1>

          <div style={{ fontSize: 17, color: "var(--tm)", lineHeight: 1.85 }}>
            <p style={pStyle}>
              These terms apply to your use of this website, the website of {PRACTICE}. By using the website, you
              agree to these terms.
            </p>

            <h2 className="fd" style={h2Style}>Medical Information</h2>
            <p>
              The information on this website is general and educational. It is not medical advice and does not
              create a doctor-patient relationship. Please contact the practice about your own care, and call 911 in
              an emergency.
            </p>

            <h2 className="fd" style={h2Style}>Website Content</h2>
            <p>
              The content on this website belongs to {PRACTICE} unless stated otherwise. Please do not copy it for
              commercial use without our permission.
            </p>

            <h2 className="fd" style={h2Style}>Links to Other Websites</h2>
            <p>
              This website may link to websites run by others. We are not responsible for their content or their
              privacy practices.
            </p>

            <h2 id="text-messaging-program" className="fd" style={h2Style}>Text Messaging Program</h2>
            <p style={pStyle}>
              By opting in, you agree to receive {PRACTICE} notifications and alerts. Opting in is optional, and
              informational and promotional messages are separate choices.
            </p>
            <p style={pStyle}>
              Informational messages are about appointments you have booked or asked about, and replies to messages
              you send us. Promotional messages are occasional news and offers about our services, sent only if you
              opt in to them separately.
            </p>
            <p style={pStyle}>
              Message and data rates may apply. Message frequency varies. Carriers are not liable for delayed or
              undelivered messages.
            </p>
            <p style={pStyle}>Text HELP for help or STOP to cancel.</p>
            <p>
              Program contact: {PRACTICE}, {ADDRESS},{" "}
              <a href={`tel:${PHONE_TEL}`} style={{ color: "var(--gold)" }}>
                {PHONE}
              </a>
              . How we handle text-messaging information is described in our{" "}
              <Link href="/privacy-policy" style={{ color: "var(--gold)", textDecoration: "underline" }}>
                Privacy Policy
              </Link>
              .
            </p>

            <h2 className="fd" style={h2Style}>Changes to These Terms</h2>
            <p style={pStyle}>
              We may update these terms from time to time, and we will post any changes on this page.
            </p>

            <p style={{ marginTop: 36, fontSize: 15 }}>Last Updated: December 2026</p>
          </div>
        </div>
      </section>

      <Footer />
    </>
  );
}
