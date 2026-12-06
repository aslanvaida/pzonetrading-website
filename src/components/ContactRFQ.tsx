import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle, ChevronDown, Crosshair, FileDown, Mail, MapPin, Phone } from 'lucide-react';
import { COMPANY, quoteCategoryTitle, type QuoteCategory } from '../lib/content';
import { buildMailto, makeReference, submitRFQ, type RFQData, type RFQResult } from '../lib/rfq';
import { useLang } from '../lib/i18n';
import { EASE, VIEWPORT, fadeUp, stagger, tween } from '../lib/motion';
import { ArrowSlide, CONTAINER, SectionHeader } from './ui';

export interface QuotePreset {
  id?: QuoteCategory;
  /** Equipment line to start the requirements with. */
  note?: string;
  /** Changes on every request so re-selecting the same category re-applies it. */
  nonce: number;
}

type Errors = Partial<Record<keyof RFQData, string>>;

const EMPTY: RFQData = { name: '', company: '', email: '', category: '', requirements: '' };


function Field({ label, error, htmlFor, children, errorId }: {
  label: string;
  error?: string;
  htmlFor: string;
  errorId: string;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col">
      <label htmlFor={htmlFor} className="font-mono text-[11px] uppercase tracking-[0.16em] text-muted">
        {label}
      </label>
      {children}
      <AnimatePresence initial={false}>
        {error && (
          <motion.p
            id={errorId}
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={tween(0.3)}
            className="pt-1.5 text-[13px] text-danger"
          >
            {error}
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  );
}

const inputBase =
  'mt-2 w-full rounded-none border-0 border-b bg-transparent px-0 py-3 text-[16px] text-ink placeholder:text-muted/60 outline-none transition-colors duration-300 focus:border-ink focus-visible:outline-none';

function ContactDetails() {
  const { t } = useLang();
  const row = 'grid grid-cols-[28px_1fr] gap-x-3 border-t border-hairline py-5';
  const label = 'font-mono text-[11px] uppercase tracking-[0.16em] text-muted';

  return (
    <div className="flex h-full flex-col bg-white p-6 md:p-10">
      <p className="max-w-[42ch] text-[17px] leading-relaxed text-ink/80">{t.contact.intro}</p>

      <div className="mt-8 flex-1">
        <div className={row}>
          <MapPin className="mt-0.5 h-4 w-4 text-signal-ink" strokeWidth={1.5} aria-hidden="true" />
          <div>
            <p className={label}>{t.contact.addressLabel}</p>
            <address className="mt-2 text-[15px] not-italic leading-relaxed">
              {t.contact.address.map((l) => (
                <span key={l} className="block">{l}</span>
              ))}
            </address>
            <p className={`${label} mt-4`}>{t.about.nationalAddress}</p>
            <p dir="ltr" className="mt-1.5 font-mono text-[15px] rtl:text-end">{COMPANY.nationalAddress}</p>
          </div>
        </div>
        <div className={row}>
          <Phone className="mt-0.5 h-4 w-4 text-signal-ink" strokeWidth={1.5} aria-hidden="true" />
          <div>
            <p className={label}>{t.contact.phoneLabel}</p>
            <a href={COMPANY.phoneHref} dir="ltr" className="mt-2 inline-block font-mono text-[15px] underline-offset-4 hover:text-signal-ink hover:underline">
              {COMPANY.phoneDisplay}
            </a>
          </div>
        </div>
        <div className={row}>
          <Mail className="mt-0.5 h-4 w-4 text-signal-ink" strokeWidth={1.5} aria-hidden="true" />
          <div>
            <p className={label}>{t.contact.emailLabel}</p>
            <a href={COMPANY.emailHref} className="mt-2 inline-block break-all font-mono text-[15px] underline-offset-4 hover:text-signal-ink hover:underline">
              {COMPANY.email}
            </a>
          </div>
        </div>
        <div className={`${row} border-b`}>
          <Crosshair className="mt-0.5 h-4 w-4 text-signal-ink" strokeWidth={1.5} aria-hidden="true" />
          <div>
            <p className={label}>{t.contact.coordsLabel}</p>
            <p dir="ltr" className="mt-2 font-mono text-[15px] text-ink/80">{COMPANY.coords}</p>
          </div>
        </div>
      </div>

      <a
        href={COMPANY.profileUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="group mt-8 inline-flex h-12 items-center justify-between gap-4 rounded-[3px] border border-ink px-5 text-[15px] font-medium text-ink transition-colors duration-300 hover:bg-ink hover:text-white"
      >
        <span className="flex items-center gap-3">
          <FileDown className="h-[18px] w-[18px]" strokeWidth={1.5} aria-hidden="true" />
          {t.contact.profile}
        </span>
        <ArrowSlide />
      </a>
    </div>
  );
}

function SuccessPanel({ reference, data, result, onReset }: {
  reference: string;
  data: RFQData;
  result: RFQResult;
  onReset: () => void;
}) {
  const { t } = useLang();
  const f = t.contact.form;
  const category = quoteCategoryTitle(t, data.category);
  const mailto = buildMailto(data, reference, category, f);
  const viaMail = result === 'mailto';

  return (
    <motion.div
      key="success"
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={tween(0.6)}
      className="flex h-full flex-col justify-center"
      role="status"
      aria-live="polite"
    >
      <svg viewBox="0 0 56 56" className="h-14 w-14" fill="none" aria-hidden="true">
        <motion.rect
          x="1" y="1" width="54" height="54" rx="3" stroke="#0B0D10" strokeWidth="1.5"
          initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.8, ease: EASE }}
        />
        <motion.path
          d="M17 29l7 7 15-16" stroke="#00AEEF" strokeWidth="2.5" strokeLinecap="square"
          initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.5, ease: EASE, delay: 0.55 }}
        />
      </svg>
      <h3 className="mt-8 font-display text-[32px] font-medium tracking-[-0.02em]">{viaMail ? f.mailtoTitle : f.successTitle}</h3>
      <p className="mt-3 max-w-[40ch] text-[15px] leading-relaxed text-muted">{viaMail ? f.mailtoBody : f.successBody}</p>
      <dl className="mt-8 grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 border-y border-hairline py-4 font-mono text-[13px]">
        <dt className="uppercase tracking-[0.14em] text-muted">{f.reference}</dt>
        <dd dir="ltr" className="text-ink">{reference}</dd>
        <dt className="uppercase tracking-[0.14em] text-muted">{f.category}</dt>
        <dd className="text-ink">{category}</dd>
      </dl>
      <div className="mt-8 flex flex-wrap gap-3">
        <a href={mailto} className="group inline-flex h-11 items-center gap-2.5 rounded-[3px] bg-ink px-5 text-[14px] font-medium text-white transition-colors hover:bg-signal-deep">
          {viaMail ? COMPANY.email : f.emailInstead}
          <ArrowSlide />
        </a>
        <button type="button" onClick={onReset} className="inline-flex h-11 items-center rounded-[3px] border border-hairline px-5 text-[14px] font-medium transition-colors hover:border-ink">
          {f.another}
        </button>
      </div>
    </motion.div>
  );
}

export function ContactRFQ({ preset }: { preset: QuotePreset | null }) {
  const { t } = useLang();
  const f = t.contact.form;
  const uid = useId();
  const [data, setData] = useState<RFQData>(EMPTY);
  const [errors, setErrors] = useState<Errors>({});
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle');
  const [result, setResult] = useState<RFQResult>('sent');
  const [reference, setReference] = useState('');
  const [honeypot, setHoneypot] = useState('');
  const [flash, setFlash] = useState(false);
  const selectRef = useRef<HTMLSelectElement>(null);

  // A category chosen from a Solutions drawer pre-fills the form.
  useEffect(() => {
    if (!preset) return;
    setStatus((s) => (s === 'sent' ? 'idle' : s));
    setData((d) => {
      // Never overwrite what the visitor has typed; add the equipment line once.
      const requirements = preset.note && !d.requirements.includes(preset.note)
        ? [d.requirements.trimEnd(), preset.note].filter(Boolean).join('\n')
        : d.requirements;
      return { ...d, category: preset.id ?? d.category, requirements };
    });
    setErrors((e) => ({ ...e, ...(preset.id && { category: undefined }), ...(preset.note && { requirements: undefined }) }));
    setFlash(true);
    const id = window.setTimeout(() => setFlash(false), 1400);
    return () => window.clearTimeout(id);
  }, [preset]);

  const set = <K extends keyof RFQData>(k: K, v: RFQData[K]) => {
    setData((d) => ({ ...d, [k]: v }));
    if (errors[k]) setErrors((e) => ({ ...e, [k]: undefined }));
  };

  const validate = (d: RFQData): Errors => {
    const e: Errors = {};
    if (!d.name.trim()) e.name = f.required;
    if (!d.company.trim()) e.company = f.required;
    if (!d.email.trim()) e.email = f.required;
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email.trim())) e.email = f.invalidEmail;
    if (!d.category) e.category = f.required;
    if (!d.requirements.trim()) e.requirements = f.required;
    return e;
  };

  const onSubmit = async (ev: FormEvent<HTMLFormElement>) => {
    ev.preventDefault();
    const e = validate(data);
    setErrors(e);
    const firstBad = (Object.keys(e) as (keyof RFQData)[])[0];
    if (firstBad) {
      document.getElementById(`${uid}-${firstBad}`)?.focus();
      return;
    }
    // Keep one reference across retries of the same request.
    const ref = status === 'error' && reference ? reference : makeReference();
    setReference(ref);
    // Bots fill hidden fields; quietly pretend success without sending.
    if (honeypot) {
      setResult('sent');
      setStatus('sent');
      return;
    }
    setStatus('sending');
    const categoryTitle = quoteCategoryTitle(t, data.category);
    try {
      setResult(await submitRFQ(data, ref, categoryTitle, f));
      setStatus('sent');
    } catch {
      setStatus('error');
    }
  };

  const reset = () => {
    setData(EMPTY);
    setErrors({});
    setStatus('idle');
    setReference('');
  };

  const ids = (k: keyof RFQData) => ({
    id: `${uid}-${k}`,
    'aria-invalid': errors[k] ? true : undefined,
    'aria-describedby': errors[k] ? `${uid}-${k}-err` : undefined,
  });
  const border = (k: keyof RFQData) => (errors[k] ? 'border-danger' : 'border-hairline');

  return (
    <section id="contact" className="scroll-mt-[68px] bg-canvas py-24 md:py-32">
      <div className={CONTAINER}>
        <SectionHeader index="03" label={t.contact.label} title={t.contact.title} />

        <motion.div
          variants={stagger(0.1)}
          initial="hidden"
          whileInView="show"
          viewport={VIEWPORT}
          className="mt-14 grid gap-px overflow-hidden rounded-[4px] border border-hairline bg-hairline lg:grid-cols-[5fr_7fr]"
        >
          <motion.div variants={fadeUp} className="bg-white">
            <ContactDetails />
          </motion.div>

          <motion.div variants={fadeUp} className="min-h-[600px] bg-white p-6 md:p-10">
            <AnimatePresence mode="wait" initial={false}>
              {status === 'sent' ? (
                <SuccessPanel key="success" reference={reference} data={data} result={result} onReset={reset} />
              ) : (
                <motion.form
                  key="form"
                  noValidate
                  onSubmit={onSubmit}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={tween(0.4)}
                  className="relative flex h-full flex-col"
                  aria-labelledby={`${uid}-title`}
                >
                  <div className="flex items-baseline justify-between border-b border-ink pb-4">
                    <h3 id={`${uid}-title`} className="font-display text-2xl font-medium tracking-[-0.015em]">{f.title}</h3>
                    <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-muted">RFQ / 01</span>
                  </div>

                  <div className="mt-8 grid flex-1 gap-x-8 gap-y-7 md:grid-cols-2">
                    <Field label={f.name} htmlFor={`${uid}-name`} errorId={`${uid}-name-err`} error={errors.name}>
                      <input {...ids('name')} type="text" autoComplete="name" value={data.name} onChange={(e) => set('name', e.target.value)} className={`${inputBase} ${border('name')}`} />
                    </Field>
                    <Field label={f.company} htmlFor={`${uid}-company`} errorId={`${uid}-company-err`} error={errors.company}>
                      <input {...ids('company')} type="text" autoComplete="organization" value={data.company} onChange={(e) => set('company', e.target.value)} className={`${inputBase} ${border('company')}`} />
                    </Field>
                    <Field label={f.email} htmlFor={`${uid}-email`} errorId={`${uid}-email-err`} error={errors.email}>
                      <input {...ids('email')} type="email" dir="ltr" autoComplete="email" inputMode="email" value={data.email} onChange={(e) => set('email', e.target.value)} className={`${inputBase} ${border('email')} rtl:text-right`} />
                    </Field>
                    <Field label={f.category} htmlFor={`${uid}-category`} errorId={`${uid}-category-err`} error={errors.category}>
                      <div className="relative">
                        <select
                          ref={selectRef}
                          {...ids('category')}
                          value={data.category}
                          onChange={(e) => set('category', e.target.value as QuoteCategory | '')}
                          className={`${inputBase} ${border('category')} cursor-pointer appearance-none pe-8 ${data.category ? '' : 'text-muted/70'} ${
                            flash ? 'bg-signal/5' : ''
                          }`}
                        >
                          <option value="" disabled>{f.categoryPlaceholder}</option>
                          {t.solutions.pillars.map((p, i) => (
                            <option key={p.id} value={p.id}>
                              {String(i + 1).padStart(2, '0')} — {p.title}
                            </option>
                          ))}
                          <option value="replacement">{t.solution01.rfqLabel}</option>
                        </select>
                        <ChevronDown className="pointer-events-none absolute end-0 top-1/2 mt-1 h-4 w-4 -translate-y-1/2 text-muted" strokeWidth={1.5} aria-hidden="true" />
                      </div>
                    </Field>
                    <div className="md:col-span-2">
                      <Field label={f.requirements} htmlFor={`${uid}-requirements`} errorId={`${uid}-requirements-err`} error={errors.requirements}>
                        <textarea
                          {...ids('requirements')}
                          rows={5}
                          value={data.requirements}
                          placeholder={f.requirementsPlaceholder}
                          onChange={(e) => set('requirements', e.target.value)}
                          className={`${inputBase} ${border('requirements')} resize-y`}
                        />
                      </Field>
                    </div>
                  </div>

                  <div aria-hidden="true" className="absolute -start-[9999px] h-px w-px overflow-hidden">
                    <label>
                      Website
                      <input type="text" name="company_website" tabIndex={-1} autoComplete="off" value={honeypot} onChange={(e) => setHoneypot(e.target.value)} />
                    </label>
                  </div>

                  <AnimatePresence initial={false}>
                    {status === 'error' && (
                      <motion.div
                        role="alert"
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={tween(0.35)}
                        className="overflow-hidden"
                      >
                        <div className="mt-8 flex gap-3 border border-danger/40 bg-danger/5 p-4 text-[14px]">
                          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-danger" strokeWidth={1.75} aria-hidden="true" />
                          <div>
                            <p className="font-medium text-ink">{f.errorTitle}</p>
                            <p className="mt-1 text-muted">
                              {f.errorBody}{' '}
                              <a
                                className="font-mono text-ink underline underline-offset-4 hover:text-signal-ink"
                                href={buildMailto(data, reference, quoteCategoryTitle(t, data.category), f)}
                              >
                                {COMPANY.email}
                              </a>
                            </p>
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  <div className="mt-10 flex justify-end">
                    <button
                      type="submit"
                      disabled={status === 'sending'}
                      className="group relative inline-flex h-12 min-w-[200px] items-center justify-between gap-6 overflow-hidden rounded-[3px] bg-signal-deep px-6 text-[15px] font-medium text-white transition-colors hover:bg-obsidian disabled:cursor-wait"
                    >
                      <span>{status === 'sending' ? f.sending : status === 'error' ? f.retry : f.submit}</span>
                      {status === 'sending' ? (
                        <span className="h-4 w-4 animate-spin rounded-full border-[1.5px] border-white/30 border-t-white" aria-hidden="true" />
                      ) : (
                        <ArrowSlide />
                      )}
                      {status === 'sending' && (
                        <motion.span
                          aria-hidden="true"
                          className="absolute inset-x-0 bottom-0 h-0.5 origin-left bg-white/70 rtl:origin-right"
                          initial={{ scaleX: 0 }}
                          animate={{ scaleX: 0.92 }}
                          transition={{ duration: 6, ease: EASE }}
                        />
                      )}
                    </button>
                  </div>
                </motion.form>
              )}
            </AnimatePresence>
          </motion.div>
        </motion.div>
      </div>
    </section>
  );
}
