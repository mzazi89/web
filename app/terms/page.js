import Link from 'next/link';

// MZAZI TECH — /terms.
//
// Written to describe what the code and the running business actually do:
// wallet top-ups and withdrawals, auto-refunds on failed fulfilment, 30-day
// bot plans, stock claimed at payment, the KES 100 referral threshold. If a
// behaviour changes, this page should change with it.

const UPDATED = '17 December 2026';

const S = { color: 'var(--ink)', fontWeight: 700 };

const SECTIONS = [
  {
    id: 'who',
    title: 'Who we are',
    body: (
      <>
        <p>
          MZAZI TECH INC is a small technology company in Nairobi, Kenya. It is owned and run
          by Dominic Mokua Kerubo. These terms are the agreement between you and us.
        </p>
        <p>
          They cover everything on this website: websites we design and build for you, panel
          hosting, VPS servers, the WhatsApp bots (QUARTZ XD and MZAZI XMD), the MZAZI API,
          data bundles, the temporary email and temporary number tools, custom work we do for
          you, and the wallet you pay with.
          Creating an account or buying something means you accept them. If you don’t,
          please don’t use the site.
        </p>
      </>
    ),
  },

  {
    id: 'accounts',
    title: 'Your account',
    body: (
      <>
        <p>
          You need to be 18 or older, or have a parent or guardian’s permission, to hold an
          account. Give us a real email address so we can reach you.
        </p>
        <p>
          Keep your password to yourself. Anything done through your login counts as done by
          you, so tell us straight away if you think someone else has it. We can suspend or
          close accounts that break these terms, and we’ll tell you why when we do.
        </p>
      </>
    ),
  },

  {
    id: 'wallet',
    title: 'The wallet, top-ups and withdrawals',
    body: (
      <>
        <p>
          Most things here are paid from a wallet inside your account. It holds Kenyan
          shillings. You top it up with M-PESA, a card, or an invoice. Card and mobile money
          payments are handled by Paystack, IntaSend and Safaricom’s M-PESA service, and we
          only add money to your wallet once the payment is confirmed on our server.
        </p>
        <p>
          The wallet is not a bank account. It doesn’t earn interest, and you can’t send a
          balance to another customer. You can send it back to your own M-PESA number from the
          wallet page. The limits and any fee are shown there before you confirm: the
          minimum is KES 50 per withdrawal and the maximum is KES 150,000.
        </p>
        <p>
          If you pay and the thing you paid for can’t be delivered (a VPS that sold out while
          you were paying, a bot plan that failed to activate, a bundle Safaricom didn’t
          deliver), the money goes back into your wallet automatically. You don’t have to ask.
        </p>
      </>
    ),
  },

  {
    id: 'prices',
    title: 'Prices, renewals and expiry',
    body: (
      <>
        <p>
          Prices are in Kenyan shillings and the price you see before you pay is the price we
          charge. We can change prices, but a change never applies to time you’ve already
          paid for.
        </p>
        <p>
          Everything is prepaid. Panel hosting runs monthly, WhatsApp bot plans run for 30
          days, and VPS billing is shown on the order page. When a plan runs out the service
          stops. Anything stored on a panel or VPS after that may be removed, so keep your
          own copy of anything you can’t afford to lose.
        </p>
      </>
    ),
  },

  {
    id: 'panel',
    title: 'Panel hosting',
    body: (
      <>
        <p>
          You pick a package, we create the server on a Pterodactyl panel after payment
          clears, and the panel login appears in your dashboard.
        </p>
        <p>
          What you run inside it is yours: the files, the mods, the plugins, the people you
          give access. You’re responsible for all of it, and for keeping your own backups. If
          a server is using far more than its package allows and it’s affecting other
          customers, we may ask you to move up a plan or limit it.
        </p>
      </>
    ),
  },

  {
    id: 'vps',
    title: 'VPS servers',
    body: (
      <>
        <p>
          VPS instances come with root access. Stock is real and claimed at the moment you
          pay, which is why a package can show as available on the page and sell out while
          you are paying. If that happens, the order fails and your wallet is refunded in
          full.
        </p>
        <p>
          You get the login details in your dashboard once the instance is up. Root means
          root: keeping the server patched, secured and clean is your job. We may suspend an
          instance that is being used to attack other systems, send spam, host illegal
          content, or otherwise break these terms.
        </p>
      </>
    ),
  },

  {
    id: 'bots',
    title: 'WhatsApp bots',
    body: (
      <>
        <p>
          You link a number by asking for a pairing code in your dashboard. It links the same
          way WhatsApp Web does, as a device on your own WhatsApp account: <em>Linked
          devices</em>. The running bot picks the pairing job from the queue, so it can take
          a few minutes. Only link a number you own or have permission to use.
        </p>
        <p>
          Bot plans last 30 days and allow a set number of devices, shown on the plans page
          before you buy. If a plan fails to activate, the charge is refunded to your wallet
          automatically.
        </p>
        <p>
          <strong style={S}>WhatsApp’s own rules still apply.</strong> Meta can ban or limit
          a number that sends bulk or unwanted messages, and no bot can undo that. Don’t use
          a bot for spam, scams, harassment, impersonation, or anything illegal. If a bot on
          your account is doing that, we can disconnect it and cancel the plan, and we won’t
          refund the days left.
        </p>
      </>
    ),
  },

  {
    id: 'api',
    title: 'The developer API',
    body: (
      <>
        <p>
          API keys belong to your account. Every key has a daily limit, and there’s a free
          tier so you can try things before paying. Keep your keys private, because calls
          made with your key are charged and counted as yours.
        </p>
        <p>
          Don’t resell the endpoints as your own API, don’t work around the limits, and don’t
          do anything that degrades the service for other developers. We can throttle or
          revoke a key that is being abused, and we can change limits and quotas as the
          platform grows.
        </p>
      </>
    ),
  },

  {
    id: 'tools',
    title: 'Data bundles, temporary email and temporary numbers',
    body: (
      <>
        <p>
          <strong style={S}>Data bundles</strong> are delivered through Safaricom to the
          number on your order. Check that number before you confirm: we send to exactly what
          you typed, and a bundle that has already been delivered can’t be pulled back. If
          Safaricom fails to deliver, the money goes back to your wallet.
        </p>
        <p>
          <strong style={S}>Temporary email addresses and temporary numbers</strong> are for
          receiving verification codes for your own accounts. They are shared, disposable
          and public by design, so never use them for anything private or important. Using
          them for fraud, fake accounts, evading a ban, or anything unlawful is a straight
          breach of these terms.
        </p>
      </>
    ),
  },

  {
    id: 'custom',
    title: 'Custom work',
    body: (
      <p>
        Integrations, internal tools and migrations are agreed in writing first: what we’ll
        do, what it costs, and when. For that kind of job the written scope is what counts,
        and where it differs from this page, the scope wins.
      </p>
    ),
  },

  {
    id: 'websites',
    title: 'Websites we design and build',
    body: (
      <>
        <p>
          Websites are quoted per project and start at KES 25,000. The written quote and scope
          we send you is what we deliver; anything asked for outside it gets its own quote
          before we start.
        </p>
        <p>
          When the site goes live we hand over the domain name, the source code and the
          administrator accounts, so the site is yours. You’re responsible for giving us
          accurate content and for having the right to use the text, photos and logos you send
          us.
        </p>
        <p>
          The build price includes maintenance for the first 24 months: small content edits,
          fixing faults, security updates, backups and small tweaks to the pages we built. New
          pages, new features, a redesign, and bills paid to other companies (domain
          registration, hosting, paid plugins or stock images) are not part of it and are
          quoted separately. After the 24 months you can keep running the site yourself or ask
          us for a care plan.
        </p>
      </>
    ),
  },

  {
    id: 'referrals',
    title: 'Referrals',
    body: (
      <p>
        Every account gets a referral link. When someone you invited pays us KES 100 or more
        for the first time, the bonus shown on your referral page lands in your wallet.
        Inviting yourself, using fake accounts, or orders that get refunded don’t count.
        We can change or end the referral programme at any time.
      </p>
    ),
  },

  {
    id: 'acceptable-use',
    title: 'What you must not do',
    body: (
      <>
        <p>On any part of the service, don’t:</p>
        <ul style={{ paddingLeft: 20, listStyle: 'disc' }}>
          <li>break the law, or help someone else break it;</li>
          <li>run scams, phishing, malware, or anything meant to harm people or their devices;</li>
          <li>send bulk or unsolicited WhatsApp messages, or automate spam;</li>
          <li>attack, scan or overload systems that aren’t yours, including ours and other customers’;</li>
          <li>pretend to be someone else, or impersonate a brand;</li>
          <li>host or distribute sexual content involving children, or any other illegal material;</li>
          <li>resell or share access to the service without our written permission;</li>
          <li>work around the package limits, or use free credit for something it clearly wasn’t meant for.</li>
        </ul>
      </>
    ),
  },

  {
    id: 'suspension',
    title: 'When we suspend or close a service',
    body: (
      <>
        <p>
          We can suspend or close a service, or your account, if it’s being used to break
          these terms, if it’s behind a fraud or a chargeback, if we’re required to by law or
          by a provider, or if it’s putting other customers or the company at risk. Where it
          makes sense, we’ll warn you first.
        </p>
        <p>
          You can ask us to close your account at any time by messaging us. What we keep
          afterwards is set out in the{' '}
          <Link href="/privacy" className="link">privacy policy</Link>. If we ever stop
          offering a service, we’ll give notice and put the unused prepaid days back in your
          wallet.
        </p>
      </>
    ),
  },

  {
    id: 'refunds',
    title: 'Refunds',
    body: (
      <>
        <p>
          Money that wasn’t earned comes back automatically: a VPS that sold out, a bot plan
          that didn’t activate, a bundle that wasn’t delivered. It lands in your wallet, and
          from the wallet you can withdraw it to M-PESA.
        </p>
        <p>
          Beyond that, time you’ve already used isn’t refundable. If something we run is
          broken and you’d rather not wait for a fix, message us: we’ll look at the unused
          days case by case. None of this takes away rights you have under Kenyan consumer
          law.
        </p>
      </>
    ),
  },

  {
    id: 'availability',
    title: 'Availability and other companies we rely on',
    body: (
      <>
        <p>
          We run on rented infrastructure and other companies’ services: Vercel and Neon for
          the website and database, Safaricom for M-PESA and data bundles, Paystack and
          IntaSend for payments, Meta for WhatsApp, and upstream providers for the panel and
          VPS machines. When one of them has a bad day, we have a bad day too.
        </p>
        <p>
          We work to keep everything online and we tell you about planned work where we can,
          but these terms don’t promise a specific uptime percentage, and they don’t promise
          that any particular feature will exist forever.
        </p>
      </>
    ),
  },

  {
    id: 'liability',
    title: 'Limits on our responsibility',
    body: (
      <>
        <p>
          The services are provided as they are. We don’t warrant that they’ll be free of
          faults, or fit for a particular purpose you have in mind.
        </p>
        <p>
          We aren’t liable for lost profits, lost sales, lost data, or other indirect losses
          that come out of using the service. Where the law lets us limit it, our total
          liability for any claim is limited to what you paid for the affected service in the
          three months before the claim arose. Nothing here limits liability for fraud, or
          for anything else that can’t legally be limited.
        </p>
        <p>
          If a third party brings a claim against us because of what you did with the service
          (something you hosted, sent or published), you agree to cover the reasonable cost
          of it.
        </p>
      </>
    ),
  },

  {
    id: 'changes',
    title: 'Changes to these terms',
    body: (
      <p>
        We update this page when something changes, and the date at the top always matches
        the current version. If a change is significant, such as pricing, refunds, or what
        you’re allowed to do, we’ll let you know by email or in your dashboard before it
        takes effect. Carrying on using the service after a change means you accept the new
        version.
      </p>
    ),
  },

  {
    id: 'law',
    title: 'Law and disputes',
    body: (
      <p>
        These terms are governed by the laws of Kenya, and the Kenyan courts have
        jurisdiction over any dispute. Before filing anything, message us first. Most
        problems are a WhatsApp message away from being fixed.
      </p>
    ),
  },

  {
    id: 'contact',
    title: 'Contact',
    body: (
      <>
        <p>Questions about these terms reach the same people who run the service:</p>
        <ul style={{ paddingLeft: 20, listStyle: 'disc' }}>
          <li>WhatsApp: +254 743 177 847</li>
          <li>Calls and SMS: +254 741 388 986</li>
          <li>Email: mzazitechinc@gmail.com</li>
          <li>Monday to Friday, 8:00 am to 5:30 pm, and Saturday, 8:00 am to 1:00 pm (EAT)</li>
        </ul>
        <p>
          Or use the <Link href="/contact" className="link">contact page</Link>.
        </p>
      </>
    ),
  },
];

export const metadata = {
  title: 'Terms of Service',
  description:
    'How MZAZI TECH INC sells hosting, VPS servers, WhatsApp bots and API access: wallet, renewals, refunds, what you may not do, and the limits on both sides.',
  alternates: { canonical: 'https://www.mzazi.shop/terms' },
};

export default function TermsPage() {
  return (
    <div style={{ backgroundColor: 'var(--page-tint)', minHeight: '70vh' }}>
      <section className="relative overflow-hidden" style={{ paddingTop: 24, paddingBottom: 24 }}>
        <div className="container-site relative">
          <div className="max-w-3xl">
            <div><Link href="/" className="mono text-[11px] uppercase tracking-[0.14em]" style={{ color: 'var(--muted)', textDecoration: 'none' }}>← Back to home</Link></div>
            <p className="eyebrow mt-5">Legal</p>
            <h1 className="headline mt-4" style={{ fontSize: 'clamp(2rem, 4.4vw, 3.2rem)' }}>
              Terms of service<span className="accent">.</span>
            </h1>
            <p className="mono text-[10px] uppercase tracking-[0.14em] mt-4" style={{ color: 'var(--dim)' }}>
              Last updated: {UPDATED}
            </p>
            <p className="lede mt-4" style={{ fontSize: '0.95rem', color: 'var(--muted)', maxWidth: 620 }}>
              The short version: you pay in shillings from a wallet, you get what you paid for,
              you don’t do anything illegal with it, and if an order fails the money goes back
              to your wallet. The rest is the detail behind that.
            </p>
          </div>
        </div>
      </section>

      <section className="section" style={{ paddingTop: 17, paddingBottom: 24 }}>
        <div className="container-site max-w-6xl">
          <div className="grid lg:grid-cols-12 gap-4">
            {/* TOC */}
            <aside className="lg:col-span-3">
              <div className="card p-5 lg:sticky lg:top-32">
                <p className="mono text-[10px] uppercase tracking-[0.18em] mb-4" style={{ color: 'var(--dim)' }}>Contents</p>
                <div className="space-y-0.5">
                  {SECTIONS.map(s => (
                    <a key={s.id} href={`#${s.id}`}
                      className="mono block text-[11px] py-1.5 px-2"
                      style={{ color: 'var(--muted)', textDecoration: 'none' }}>
                      {s.title}
                    </a>
                  ))}
                </div>
                <div style={{ marginTop: 14, paddingTop: 12, borderTop: '1px solid var(--line-soft)' }}>
                  <Link href="/privacy" className="mono block text-[11px] py-1.5 px-2" style={{ color: 'var(--muted)', textDecoration: 'none' }}>
                    Privacy policy →
                  </Link>
                </div>
              </div>
            </aside>

            {/* Body */}
            <div className="lg:col-span-9">
              {SECTIONS.map((s, i) => (
                <section key={s.id} id={s.id} className="scroll-mt-32" style={{ padding: '19px 8px', borderTop: i === 0 ? 'none' : '1px solid var(--line-soft)' }}>
                  <div className="grid sm:grid-cols-12 gap-4">
                    <span className="mono text-[11px] sm:col-span-2" style={{ color: 'var(--brand)', paddingTop: 3 }}>{String(i + 1).padStart(2, '0')}</span>
                    <div className="sm:col-span-10">
                      <h2 className="section-title text-lg mb-3" style={{ color: 'var(--ink)' }}>{s.title}</h2>
                      <div className="text-sm leading-relaxed space-y-3" style={{ color: 'var(--ink-2)' }}>{s.body}</div>
                    </div>
                  </div>
                </section>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
