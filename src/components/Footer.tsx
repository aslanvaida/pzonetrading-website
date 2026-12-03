import { ArrowUp } from 'lucide-react';
import { COMPANY } from '../lib/content';
import { useLang } from '../lib/i18n';
import { CONTAINER, Logo } from './ui';

export function Footer() {
  const { t } = useLang();
  const heading = 'font-mono text-[11px] uppercase tracking-[0.18em] text-muted-dark';
  const link = 'text-white/80 transition-colors duration-300 hover:text-white';
  const year = new Date().getFullYear();

  return (
    <footer className="overflow-hidden bg-obsidian/60 text-white">
      <div className={`${CONTAINER} pt-16 md:pt-20`}>
        <div className="grid border-y border-white/10 md:grid-cols-2 lg:grid-cols-4">
          <div className="py-8 md:pe-8">
            <Logo />
            <p className="mt-6 max-w-[38ch] text-[15px] leading-relaxed text-muted-dark">{t.footer.statement}</p>
          </div>

          <nav aria-label={t.footer.quickLinks} className="border-t border-white/10 py-8 md:border-s md:border-t-0 md:ps-8">
            <h2 className={heading}>{t.footer.quickLinks}</h2>
            <ul className="mt-5 space-y-3 text-[15px]">
              <li><a className={link} href="#home">{t.footer.home}</a></li>
              <li><a className={link} href="#brands">{t.footer.distributorships}</a></li>
              <li>
                <a className={link} href={COMPANY.profileUrl} target="_blank" rel="noopener noreferrer">
                  {t.footer.profile}
                </a>
              </li>
              <li><a className={link} href="#contact">{t.footer.contactUs}</a></li>
            </ul>
          </nav>

          <div className="border-t border-white/10 py-8 lg:border-s lg:border-t-0 lg:ps-8">
            <h2 className={heading}>{t.footer.direct}</h2>
            <ul className="mt-5 space-y-3 font-mono text-[14px]">
              <li><a className={link} dir="ltr" href={COMPANY.phoneHref}>{COMPANY.phoneDisplay}</a></li>
              <li><a className={`${link} break-all`} href={COMPANY.emailHref}>{COMPANY.email}</a></li>
            </ul>
          </div>

          <div className="border-t border-white/10 py-8 md:border-s md:ps-8 lg:border-t-0">
            <h2 className={heading}>{t.footer.hq}</h2>
            <address className="mt-5 text-[15px] not-italic leading-relaxed text-white/80">
              {t.contact.address.map((l) => (
                <span key={l} className="block">{l}</span>
              ))}
            </address>
          </div>
        </div>

        <p
          aria-hidden="true"
          dir="ltr"
          className="pz-outline-text select-none whitespace-nowrap pt-10 text-center font-display text-[15.5vw] font-semibold leading-[0.8] tracking-[-0.05em] lg:text-[14.5vw] 2xl:text-[210px]"
        >
          POWER ZONE
        </p>

        <div className="flex flex-col gap-4 border-t border-white/10 py-6 font-mono text-[11px] uppercase tracking-[0.14em] text-muted-dark md:flex-row md:items-center md:justify-between">
          <p>
            © {year} {COMPANY.legalName}. {t.footer.rights}
          </p>
          <p dir="ltr" className="hidden md:block">{COMPANY.coords}</p>
          <a href="#home" className="group inline-flex items-center gap-2 text-white/70 transition-colors hover:text-white">
            {t.footer.backToTop}
            <ArrowUp className="h-3.5 w-3.5 transition-transform duration-500 ease-industrial group-hover:-translate-y-0.5" strokeWidth={1.5} aria-hidden="true" />
          </a>
        </div>
      </div>
    </footer>
  );
}
