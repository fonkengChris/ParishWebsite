import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import Layout from '../components/Layout';
import PageHeader from '../components/ui/PageHeader';
import { card, focusRing, textLink } from '../components/ui/styles';
import { useParish } from '../contexts/ParishContext';
import { useSiteContent } from '../contexts/SiteContentContext';

/**
 * Privacy policy. Heading, subhead and "last updated" date are Site Content → Page Intros;
 * the date only shows when the parish has set one (it used to default to today's date).
 */
const List = ({ items }: { items: string[] }) => (
  <ul className="mt-3 space-y-2">
    {items.map((i) => (
      <li key={i} className="flex gap-3">
        <span className="text-gold mt-0.5" aria-hidden="true">
          ✦
        </span>
        <span>{i}</span>
      </li>
    ))}
  </ul>
);

export default function PrivacyPolicy() {
  const { parish } = useParish();
  const { content } = useSiteContent();
  const intro = content.pageIntros.privacy;
  const updated = intro.effectiveDate?.trim();

  const sections: { id: string; title: string; body: ReactNode }[] = [
    {
      id: 'collect',
      title: 'Information we collect',
      body: (
        <>
          <h3 className="font-serif font-semibold text-xl text-ink">Personal information</h3>
          <p className="mt-2">We may collect personal information that you voluntarily provide to us when you:</p>
          <List
            items={[
              'Are entered in the parish register, or create an account where the parish offers one',
              'Make a donation',
              'Contact us through our website',
              'Ask to receive messages or announcements from the parish',
              'Participate in events or apostolates',
            ]}
          />
          <p className="mt-3">
            This information may include your name, email address, phone number, mailing address, and other contact details.
          </p>
          <h3 className="mt-6 font-serif font-semibold text-xl text-ink">Automatically collected information</h3>
          <p className="mt-2">
            When you visit our website, we may automatically collect certain information about your device, including
            information about your web browser, IP address, time zone, and some of the cookies that are installed on your
            device.
          </p>
        </>
      ),
    },
    {
      id: 'use',
      title: 'How we use your information',
      body: (
        <>
          <p>We use the information we collect for various purposes, including:</p>
          <List
            items={[
              'To provide, maintain, and improve our services',
              'To process donations and manage parishioner records',
              'To send you announcements and updates about parish activities',
              'To respond to your inquiries and provide support',
              'To notify you about changes to our services or policies',
              'To detect, prevent, and address technical issues',
              'To comply with legal obligations',
            ]}
          />
        </>
      ),
    },
    {
      id: 'protection',
      title: 'Data protection',
      body: (
        <>
          <p>
            We implement appropriate technical and organizational security measures to protect your personal information
            against unauthorized access, alteration, disclosure, or destruction. However, no method of transmission over the
            Internet or electronic storage is 100% secure.
          </p>
          <p className="mt-3">
            We retain your personal information only for as long as necessary to fulfill the purposes outlined in this Privacy
            Policy, unless a longer retention period is required or permitted by law.
          </p>
        </>
      ),
    },
    {
      id: 'cookies',
      title: 'Cookies and tracking technologies',
      body: (
        <>
          <p>
            We use cookies and similar tracking technologies to track activity on our website and store certain information.
            Cookies are files with a small amount of data that may include an anonymous unique identifier.
          </p>
          <p className="mt-3">
            You can instruct your browser to refuse all cookies or to indicate when a cookie is being sent. However, if you do
            not accept cookies, you may not be able to use some portions of our website.
          </p>
        </>
      ),
    },
    {
      id: 'third-parties',
      title: 'Third-party services',
      body: (
        <>
          <p>
            Our website may contain links to third-party websites or services that are not owned or controlled by {parish.name}.
            We are not responsible for the privacy practices of these third-party services.
          </p>
          <p className="mt-3">
            We may use third-party payment processors (such as PayPal) to process donations. These services have their own
            privacy policies, and we encourage you to review them.
          </p>
        </>
      ),
    },
    {
      id: 'rights',
      title: 'Your rights',
      body: (
        <>
          <p>You have the right to:</p>
          <List
            items={[
              'Access and receive a copy of your personal information',
              'Rectify inaccurate or incomplete information',
              'Request deletion of your personal information',
              'Object to processing of your personal information',
              'Request restriction of processing your personal information',
              'Withdraw consent at any time where we rely on consent to process your information',
            ]}
          />
          <p className="mt-3">To exercise any of these rights, please contact us using the information provided below.</p>
        </>
      ),
    },
    {
      id: 'children',
      title: "Children's privacy",
      body: (
        <p>
          Our website is not intended for children under the age of 13. We do not knowingly collect personal information from
          children under 13. If you are a parent or guardian and believe that your child has provided us with personal
          information, please contact us immediately.
        </p>
      ),
    },
    {
      id: 'changes',
      title: 'Changes to this privacy policy',
      body: (
        <>
          <p>
            We may update our Privacy Policy from time to time. We will notify you of any changes by posting the new Privacy
            Policy on this page and updating the &ldquo;Last updated&rdquo; date.
          </p>
          <p className="mt-3">
            You are advised to review this Privacy Policy periodically for any changes. Changes to this Privacy Policy are
            effective when they are posted on this page.
          </p>
        </>
      ),
    },
  ];

  return (
    <Layout>
      <PageHeader
        eyebrow="About the parish"
        title={intro.heading}
        intro={
          <>
            {intro.subhead}
            {updated && <span className="block mt-2 text-sm text-ink-soft">Last updated: {updated}</span>}
          </>
        }
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-20 grid lg:grid-cols-[16rem_1fr] gap-10 lg:gap-16 items-start">
        <nav aria-label="On this page" className="hidden lg:block lg:sticky lg:top-28">
          <p className="text-[0.66rem] tracking-[0.16em] uppercase font-bold text-ink-soft">On this page</p>
          <ul className="mt-3 space-y-1.5 text-sm">
            {sections.map((s) => (
              <li key={s.id}>
                <a href={`#${s.id}`} className={`text-ink-soft hover:text-ink rounded ${focusRing}`}>
                  {s.title}
                </a>
              </li>
            ))}
            <li>
              <a href="#contact" className={`text-ink-soft hover:text-ink rounded ${focusRing}`}>
                Contact us
              </a>
            </li>
          </ul>
        </nav>

        <div className="min-w-0 max-w-3xl">
          <p className="text-lg text-ink leading-relaxed">
            At {parish.name}, we are committed to protecting your privacy and ensuring the security of your personal
            information. This Privacy Policy explains how we collect, use, disclose, and safeguard your information when you
            visit our website and use our services.
          </p>
          <p className="mt-4 text-lg text-ink leading-relaxed">
            By using our website, you consent to the collection and use of information in accordance with this policy.
          </p>

          <div className="mt-12 space-y-12">
            {sections.map((s) => (
              <section key={s.id} id={s.id} aria-labelledby={`${s.id}-h`} className="scroll-mt-28">
                <h2 id={`${s.id}-h`} className="font-serif font-medium text-ink text-2xl md:text-3xl">
                  {s.title}
                </h2>
                <div className="mt-4 text-ink-soft leading-relaxed">{s.body}</div>
              </section>
            ))}

            <section id="contact" aria-labelledby="contact-h" className={`scroll-mt-28 ${card} p-6 sm:p-8`}>
              <h2 id="contact-h" className="font-serif font-medium text-ink text-2xl md:text-3xl">
                Contact us
              </h2>
              <p className="mt-3 text-ink-soft leading-relaxed">
                If you have any questions about this Privacy Policy or our data practices, please contact us:
              </p>
              <p className="mt-4 font-semibold text-ink">{parish.name}</p>
              <p className="text-ink-soft">{parish.diocese}</p>
              <Link to="/contact" className={`mt-4 inline-block ${textLink}`}>
                Visit our contact page <span aria-hidden="true">→</span>
              </Link>
            </section>
          </div>
        </div>
      </div>
    </Layout>
  );
}
