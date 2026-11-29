import { SITE_NAME } from '@/lib/brand';
import type { Metadata } from 'next';
import styles from './page.module.css';

export const metadata: Metadata = {
  title: 'Privacy Policy',
  description: `Privacy policy for ${SITE_NAME}`,
  alternates: {
    canonical: '/privacy',
  },
};

export default function PrivacyPage() {
  return (
    <>
      <article className={`page-content ${styles.article}`}>
        <header className={styles.header}>
          <h1 className={styles.title}>
            Privacy Policy
          </h1>
        </header>

        <div className={styles.body}>
          <p>
            {SITE_NAME} collects minimal data to provide you with a better experience.
          </p>

          <h2 className={styles.heading}>Newsletter Subscription</h2>
          <p>
            If you subscribe to the newsletter, we collect your email address to send you
            occasional updates about new poems. You can unsubscribe at any time using the
            link in any email.
          </p>

          <h2 className={styles.heading}>Email Tracking</h2>
          <p>
            Newsletter, new-poem and comment-reply emails contain a small image and
            tracked links. When you open an email or click a link in it, we record which
            email, your email address, the time, the link clicked, and your mail
            app&apos;s browser identifier. This tells us whether emails are read. Blocking
            images in your mail app stops open tracking. The plain-text version of each
            email has no tracking.
          </p>

          <h2 className={styles.heading}>Analytics</h2>
          <p>
            We use Vercel Analytics to understand how visitors use the site. This collects
            anonymous usage data and does not track individual visitors on the site.
          </p>

          <h2 className={styles.heading}>Comments and Likes</h2>
          <p>
            Comments and likes are stored to display on the site. Comments include the
            name you provide and your message. No account is required.
          </p>
          <p>
            If you add an email to a comment, it is kept private and used only to tell you
            when someone replies to that comment. It is never shown on the site. Every
            reply email has an unsubscribe link, and removing a comment deletes its email.
          </p>

          <h2 className={styles.heading}>Contact</h2>
          <p>
            For any privacy concerns, contact{' '}
            <a
              href="mailto:desmond.blume@gmail.com"
              className={styles.link}
            >
              desmond.blume@gmail.com
            </a>
          </p>
        </div>
      </article>
    </>
  );
}
