import type { Metadata } from "next";
import Link from "next/link";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import Breadcrumbs from "@/components/Breadcrumbs";
import { CookieSettingsLink } from "@/components/analytics/CookieSettingsLink";

const TITLE = "Privacy Policy | Oasis Vein & Vitality";
const DESCRIPTION =
  "How Oasis Vein & Vitality collects, uses, shares and protects information gathered through our website. Read our full privacy policy.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/privacy-policy" },
  openGraph: { title: TITLE, description: DESCRIPTION, url: "/privacy-policy" },
  twitter: { title: TITLE, description: DESCRIPTION },
};

// Text-messages section values: practice name and phone as the site footer
// publishes them (no legal entity name is stated in this repo).
const PRACTICE = "Oasis Vein & Vitality";
const PHONE = "480-720-7044";
const PHONE_TEL = "4807207044";

const pStyle: React.CSSProperties = { marginBottom: 16 };

const h2Style: React.CSSProperties = {
  fontSize: "clamp(22px,2.2vw,28px)",
  fontWeight: 700,
  color: "var(--td)",
  lineHeight: 1.2,
  marginTop: 36,
  marginBottom: 16,
};

export default function PrivacyPolicyPage() {
  return (
    <>
      <Navbar />

      <section style={{ background: "var(--ow)", padding: "180px 0 100px" }}>
        <div className="mx-sm" style={{ maxWidth: 760, margin: "0 auto" }}>
          <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Privacy Policy" }]} />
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
            Privacy Policy
          </h1>

          <div style={{ fontSize: 17, color: "var(--tm)", lineHeight: 1.85 }}>
            <p style={{ marginBottom: 16 }}>
              This privacy policy discloses the privacy practices for oasisvv.com. This privacy policy applies solely
              to information collected by this website. It will notify you of the following:
            </p>
            <ol style={{ paddingLeft: 22, marginBottom: 24, display: "flex", flexDirection: "column", gap: 8 }}>
              <li>
                What personally identifiable information is collected from you through the website, how it is used and
                with whom it may be shared.
              </li>
              <li>What choices are available to you regarding the use of your data.</li>
              <li>The security procedures in place to protect the misuse of your information.</li>
              <li>How you can correct any inaccuracies in the information.</li>
            </ol>

            <h2 className="fd" style={h2Style}>Information Collection, Use, and Sharing</h2>
            <p>
              We are the sole owners of the information collected on this site. We only have access to/collect
              information that you voluntarily give us via email, through forms on this website, or other direct contact
              from you. Information submitted through forms on this site is collected and processed on our behalf by
              Cognito Forms, a HIPAA-compliant third-party form provider operating under a Business Associate
              Agreement. We will not sell or
              rent this information to anyone. We will use your information to respond to you, regarding the reason
              you contacted us. Unless you ask us not to, we may contact you via email in the future to tell you about
              specials, new products or services, or changes to this privacy policy.
            </p>

            <h2 className="fd" style={h2Style}>Website Analytics</h2>
            <p>
              If you allow it in our cookie banner, we use Google Analytics to count visits to our public pages.
              Google Analytics sets cookies so repeat visits can be told apart. It is not used on our contact form,
              payment plan or medical treatment pages, and it does not receive anything you enter in a form. If you
              decline, or your browser sends a Global Privacy Control signal, Google Analytics does not load. You can
              change your choice at any time with the{" "}
              <span style={{ color: "var(--gold)", textDecoration: "underline" }}>
                <CookieSettingsLink />
              </span>{" "}
              link at the bottom of every page.
            </p>

            <h2 className="fd" style={h2Style}>Your Access to and Control Over Information</h2>
            <p style={{ marginBottom: 16 }}>
              You may opt out of any future contacts from us at any time. You can do the following at any time by
              contacting us via the email address or phone number given on our website:
            </p>
            <ul style={{ paddingLeft: 22, marginBottom: 24, display: "flex", flexDirection: "column", gap: 8 }}>
              <li>See what data we have about you, if any.</li>
              <li>Change/correct any data we have about you.</li>
              <li>Have us delete any data we have about you.</li>
              <li>Express any concern you have about our use of your data.</li>
            </ul>

            <h2 className="fd" style={h2Style}>Security</h2>
            <p>
              We take precautions to protect your information. When you submit sensitive information via the website,
              your information is protected both online and offline. Wherever we collect sensitive information, that
              information is encrypted and transmitted to us in a secure way. While we use encryption to protect
              sensitive information transmitted online, we also protect your information offline. Only employees who
              need the information to perform a specific job are granted access to personally identifiable
              information. The computers/servers in which we store personally identifiable information are kept in a
              secure environment.
            </p>

            <h2 id="text-messages" className="fd" style={h2Style}>Text Messages</h2>
            <p style={pStyle}>
              This section applies if you opt in to text messages from {PRACTICE}. Opting in is optional.
              Informational messages and promotional messages are separate choices, and you can agree to one without
              the other.
            </p>
            <p style={pStyle}>
              <strong>What we may send.</strong> Informational messages are about appointments you have booked or
              asked about, and replies to messages you send us. Promotional messages are occasional news and offers
              about our services, and you receive them only if you opt in to them separately.
            </p>
            <p style={pStyle}>
              <strong>Consent.</strong> By providing your number and opting in, you consent to receive automated
              informational messages, and, if you also opt in to them, automated promotional messages from {PRACTICE}.
            </p>
            <p style={pStyle}>
              <strong>No sharing of your opt-in.</strong> Text messaging originator opt-in data and consent will not
              be shared with any third parties, excluding aggregators and providers of the text message services.
            </p>
            <p style={pStyle}>
              <strong>Opting out.</strong> You can cancel the SMS service at any time. Just text &ldquo;STOP&rdquo; to
              our number, or reply &ldquo;STOP&rdquo; to any message from us. We will send a confirmation message to
              acknowledge your request, and you will receive no further text messages from us unless you opt in again.
            </p>
            <p style={pStyle}>
              <strong>Help.</strong> Reply HELP for assistance, or call the practice at{" "}
              <a href={`tel:${PHONE_TEL}`} style={{ color: "var(--gold)" }}>
                {PHONE}
              </a>
              .
            </p>
            <p style={pStyle}>Message and data rates may apply. Message frequency varies.</p>
            <p style={pStyle}>
              <strong>How your information is kept.</strong> We keep your mobile number and a record of the choices
              you made, with the date of each, so that we can honor them. We use that record only to send the messages
              you chose and to respect an opt-out, and it is available only to the practice and to the providers that
              deliver our text messages. Text messages are not a secure channel, so please do not send medical details
              by text.
            </p>
            <p style={pStyle}>
              <strong>Deleting your information.</strong> To ask us to delete your text-messaging information, call
              the practice at{" "}
              <a href={`tel:${PHONE_TEL}`} style={{ color: "var(--gold)" }}>
                {PHONE}
              </a>{" "}
              and ask for the practice manager. We will delete it where the law allows, keeping only what we need to
              make sure you are not texted again after opting out.
            </p>
            <p>
              Our{" "}
              <Link href="/terms-of-use" style={{ color: "var(--gold)", textDecoration: "underline" }}>
                Terms of Use
              </Link>{" "}
              describe the text messaging program.
            </p>

            <h2 className="fd" style={h2Style}>Updates</h2>
            <p>
              Our Privacy Policy may change from time to time and all updates will be posted on this page. If you feel
              that we are not abiding by this privacy policy, you should contact us immediately via telephone or via
              email at{" "}
              <a href="mailto:info@oasisvv.com" style={{ color: "var(--gold)" }}>
                info@oasisvv.com
              </a>
              .
            </p>
          </div>
        </div>
      </section>

      <Footer />
    </>
  );
}
