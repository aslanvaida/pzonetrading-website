import { motion } from 'framer-motion';
import { COMPANY } from '../lib/content';
import { useLang } from '../lib/i18n';
import { VIEWPORT, fadeUp, stagger } from '../lib/motion';
import { ArrowSlide, CONTAINER, SectionHeader } from './ui';

/** Company overview: one statement and three hairline-divided facts. */
export function About() {
  const { t } = useLang();
  const cell = 'bg-white p-6 md:p-8';
  const label = 'font-mono text-[11px] uppercase tracking-[0.16em] text-muted';

  return (
    <section id="about" className="scroll-mt-[68px] bg-canvas py-20 md:py-28">
      <div className={CONTAINER}>
        <SectionHeader index="00" label={t.about.label} title={t.about.title} intro={t.about.body} titleWidth="max-w-[26ch]" />

        <motion.div
          variants={stagger(0.08)}
          initial="hidden"
          whileInView="show"
          viewport={VIEWPORT}
          className="mt-12 grid gap-px overflow-hidden rounded-[4px] border border-hairline bg-hairline md:grid-cols-3"
        >
          <div className={cell}>
            <motion.div variants={fadeUp}>
              <h3 className={label}>{t.footer.hq}</h3>
              <div className="mt-3 text-[15px] leading-relaxed">
                {t.contact.address.map((line) => (
                  <span key={line} className="block">{line}</span>
                ))}
              </div>
            </motion.div>
          </div>
          <div className={cell}>
            <motion.div variants={fadeUp}>
              <h3 className={label}>{t.about.nationalAddress}</h3>
              <div className="mt-3 font-mono text-lg" dir="ltr">
                <span className="block rtl:text-end">{COMPANY.nationalAddress}</span>
              </div>
            </motion.div>
          </div>
          <div className={cell}>
            <motion.div variants={fadeUp}>
              <h3 className={label}>{t.footer.profile}</h3>
              <div className="mt-3">
                <a
                  href={COMPANY.profileUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group inline-flex items-center gap-3 text-[15px] font-medium transition-colors hover:text-signal-ink"
                >
                  {t.contact.profile}
                  <ArrowSlide />
                </a>
              </div>
            </motion.div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
