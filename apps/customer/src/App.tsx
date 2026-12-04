import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import type { Session } from '@supabase/supabase-js';
import {
  ArrowRight,
  Bell,
  CalendarDays,
  CarFront,
  Check,
  Clock3,
  Gift,
  House,
  LogOut,
  MapPin,
  Menu,
  Plus,
  ShieldCheck,
  Sparkles,
  UserRound,
  Utensils,
  X,
} from 'lucide-react';
import AuthPage from './AuthPage';
import { supabase } from './supabase';

type Tab = 'home' | 'book' | 'track' | 'rewards' | 'account';
type PackageId = 'express' | 'standard' | 'full' | 'premium';
type CookiePreferences = { analytics: boolean; marketing: boolean };

const defaultCookiePreferences: CookiePreferences = { analytics: false, marketing: false };
const cookiePreferencesStorageKey = 'chill-zone-cookie-preferences';

function readCookiePreferences(): CookiePreferences {
  const saved = window.localStorage.getItem(cookiePreferencesStorageKey);
  if (!saved) return { ...defaultCookiePreferences };

  const parsed: unknown = JSON.parse(saved);
  if (
    typeof parsed === 'object' &&
    parsed !== null &&
    'analytics' in parsed &&
    typeof parsed.analytics === 'boolean' &&
    'marketing' in parsed &&
    typeof parsed.marketing === 'boolean'
  ) {
    return { analytics: parsed.analytics, marketing: parsed.marketing };
  }

  throw new Error('Saved cookie settings have an unexpected format.');
}

const packages: {
  id: PackageId;
  name: string;
  description: string;
  duration: string;
  price: number;
  tag?: string;
}[] = [
  {
    id: 'express',
    name: 'Express Exterior',
    description: 'A quick refresh for the outside of your vehicle.',
    duration: '20–25 min',
    price: 60,
  },
  {
    id: 'standard',
    name: 'Standard Wash',
    description: 'Exterior wash, wheels and a clean finish.',
    duration: '30–35 min',
    price: 90,
    tag: 'POPULAR',
  },
  {
    id: 'full',
    name: 'Full Valet',
    description: 'A thorough interior and exterior clean.',
    duration: '45–60 min',
    price: 180,
  },
  {
    id: 'premium',
    name: 'Premium Detail',
    description: 'Extra attention for a showroom-ready finish.',
    duration: '60–90 min',
    price: 280,
  },
];

const money = (amount: number) =>
  new Intl.NumberFormat('en-ZA', {
    style: 'currency',
    currency: 'ZAR',
    maximumFractionDigits: 0,
  }).format(amount);

function dateForBookingChoice(choice: string) {
  const bookingDay = new Date();
  if (choice === 'Tomorrow') {
    bookingDay.setDate(bookingDay.getDate() + 1);
  } else if (choice === 'Friday' || choice === 'Saturday') {
    const targetDay = choice === 'Friday' ? 5 : 6;
    bookingDay.setDate(bookingDay.getDate() + ((targetDay - bookingDay.getDay() + 7) % 7));
  }

  const year = bookingDay.getFullYear();
  const month = String(bookingDay.getMonth() + 1).padStart(2, '0');
  const day = String(bookingDay.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function App() {
  const [tab, setTab] = useState<Tab>('home');
  const [session, setSession] = useState<Session | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [showAuth, setShowAuth] = useState(false);
  const [recoveryMode, setRecoveryMode] = useState(false);
  const [bookingAuthPending, setBookingAuthPending] = useState(false);
  const [selectedPackage, setSelectedPackage] = useState<PackageId>('standard');
  const [vehicle, setVehicle] = useState('');
  const [registration, setRegistration] = useState('');
  const [date, setDate] = useState('Today');
  const [time, setTime] = useState('10:30');
  const [refreshment, setRefreshment] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const [bookingReference, setBookingReference] = useState('');
  const [bookingSubmitting, setBookingSubmitting] = useState(false);
  const [bookingError, setBookingError] = useState('');
  const [deleteAccountOpen, setDeleteAccountOpen] = useState(false);
  const [deletePassword, setDeletePassword] = useState('');
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [deleteError, setDeleteError] = useState('');
  const [notice, setNotice] = useState('');
  const [mobileMenu, setMobileMenu] = useState(false);
  const policyNoticeRef = useRef<HTMLDialogElement>(null);
  const [cookiePreferences, setCookiePreferences] = useState(defaultCookiePreferences);
  const [pendingCookiePreferences, setPendingCookiePreferences] = useState(defaultCookiePreferences);
  const [editingCookieSettings, setEditingCookieSettings] = useState(false);
  const [cookiePreferenceError, setCookiePreferenceError] = useState('');

  useEffect(() => {
    const policyNotice = policyNoticeRef.current;
    if (!policyNotice) return;
    if (!policyNotice.open) policyNotice.showModal();

    function loadPreferences() {
      try {
        const saved = readCookiePreferences();
        setCookiePreferences(saved);
        setPendingCookiePreferences(saved);
        setCookiePreferenceError('');
      } catch (error) {
        console.error('Unable to read saved cookie settings:', error);
        setCookiePreferenceError('Saved settings could not be read. You can choose again below.');
      }
    }

    loadPreferences();
    const reopenOnHistoryNavigation = (event: PageTransitionEvent) => {
      if (!event.persisted) return;
      loadPreferences();
      setEditingCookieSettings(false);
      if (!policyNotice.open) policyNotice.showModal();
    };
    window.addEventListener('pageshow', reopenOnHistoryNavigation);
    return () => window.removeEventListener('pageshow', reopenOnHistoryNavigation);
  }, []);

  useEffect(() => {
    if (!supabase) {
      setAuthLoading(false);
      return;
    }

    let active = true;
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, nextSession) => {
      if (!active) return;
      setSession(nextSession);
      if (event === 'PASSWORD_RECOVERY') {
        setRecoveryMode(true);
        setShowAuth(true);
        setBookingAuthPending(true);
      }
    });

    void supabase.auth.getSession().then(({ data: { session: currentSession } }) => {
      if (!active) return;
      setSession(currentSession);
      if (currentSession) setTab('book');
      setAuthLoading(false);
    }).catch(() => {
      if (!active) return;
      setSession(null);
      setAuthLoading(false);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (authLoading || !bookingAuthPending) return;
    if (session) {
      setTab('book');
      setBookingAuthPending(false);
    } else {
      setShowAuth(true);
    }
  }, [authLoading, bookingAuthPending, session]);

  const currentPackage = packages.find(item => item.id === selectedPackage)!;
  const total = currentPackage.price + (refreshment ? 35 : 0);
  const stamps = confirmed ? 4 : 3;

  const navItems: { id: Tab; label: string; icon: typeof House }[] = session
    ? [
        { id: 'book', label: 'Book a wash', icon: CalendarDays },
        { id: 'account', label: 'Settings', icon: UserRound },
      ]
    : [
        { id: 'home', label: 'Home', icon: House },
        { id: 'book', label: 'Book a wash', icon: CalendarDays },
        { id: 'track', label: 'Track wash', icon: CarFront },
        { id: 'rewards', label: 'Rewards', icon: Gift },
        { id: 'account', label: 'My account', icon: UserRound },
      ];

  function showNotice(message: string) {
    setNotice(message);
    window.setTimeout(() => setNotice(''), 3200);
  }

  async function finishAuthentication() {
    if (!supabase) return;
    const { data: { session: currentSession } } = await supabase.auth.getSession();
    setSession(currentSession);
    setRecoveryMode(false);
    setShowAuth(false);
    if (bookingAuthPending && currentSession) {
      setTab('book');
      setBookingAuthPending(false);
    }
  }

  async function signOut() {
    if (supabase) await supabase.auth.signOut({ scope: 'local' });
    setSession(null);
    setTab('home');
    setConfirmed(false);
    setBookingReference('');
    showNotice('You have been signed out.');
  }

  async function confirmBooking() {
    if (!vehicle.trim() || !registration.trim()) {
      showNotice('Add your vehicle name and registration to continue.');
      return;
    }

    if (!session || !supabase) {
      setBookingAuthPending(true);
      setShowAuth(true);
      return;
    }

    setBookingError('');
    setBookingSubmitting(true);
    try {
      const { data, error } = await supabase
        .from('bookings')
        .insert({
          service_slug: selectedPackage,
          vehicle_name: vehicle.trim(),
          registration_number: registration.trim().toUpperCase(),
          preferred_date: dateForBookingChoice(date),
          preferred_time: time,
          refreshment_selected: refreshment,
        })
        .select('id')
        .single();

      if (error) throw error;
      setBookingReference(`CZ-${data.id.slice(0, 8).toUpperCase()}`);
      setConfirmed(true);
      setTab('book');
      showNotice('Your booking has been submitted.');
    } catch (caught) {
      console.error('Unable to submit booking:', caught);
      setBookingError('Your booking could not be submitted. Please check your connection and try again.');
    } finally {
      setBookingSubmitting(false);
    }
  }

  async function deleteAccount(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setDeleteError('');
    if (!supabase || !session?.user.email) {
      setDeleteError('Your account session is unavailable. Sign in again and retry.');
      return;
    }

    setDeleteBusy(true);
    try {
      const { data: authData, error: reauthError } = await supabase.auth.signInWithPassword({
        email: session.user.email,
        password: deletePassword,
      });
      if (reauthError) throw reauthError;
      if (!authData.session) throw new Error('Please sign in again before deleting your account.');

      const { error: deleteErrorFromFunction } = await supabase.functions.invoke('delete-account', {
        headers: { Authorization: `Bearer ${authData.session.access_token}` },
      });
      if (deleteErrorFromFunction) throw deleteErrorFromFunction;

      await supabase.auth.signOut({ scope: 'local' });
      setSession(null);
      setTab('home');
      setConfirmed(false);
      setBookingReference('');
      setDeleteAccountOpen(false);
      setDeletePassword('');
      showNotice('Your account and its booking records have been deleted.');
    } catch (caught) {
      setDeleteError(caught instanceof Error ? caught.message : 'Account deletion failed. Please try again.');
    } finally {
      setDeleteBusy(false);
    }
  }

  function cancelAccountDeletion() {
    setDeleteAccountOpen(false);
    setDeletePassword('');
    setDeleteError('');
  }

  function openTab(next: Tab) {
    if (!session && (next === 'book' || next === 'account')) {
      setMobileMenu(false);
      setBookingAuthPending(true);
      if (!authLoading) setShowAuth(true);
      return;
    }

    const permittedTab = session && next !== 'book' && next !== 'account' ? 'book' : next;
    setTab(permittedTab);
    setMobileMenu(false);
  }

  function updateCookiePreference(category: keyof CookiePreferences, enabled: boolean) {
    setPendingCookiePreferences(current => ({ ...current, [category]: enabled }));
  }

  function saveCookiePreferences(preferences: CookiePreferences) {
    try {
      window.localStorage.setItem(cookiePreferencesStorageKey, JSON.stringify(preferences));
    } catch (error) {
      console.error('Unable to save cookie settings:', error);
      setCookiePreferenceError('Your settings could not be saved. Check that browser storage is enabled and try again.');
      setEditingCookieSettings(true);
      return;
    }

    setCookiePreferences(preferences);
    setPendingCookiePreferences(preferences);
    setCookiePreferenceError('');
    setEditingCookieSettings(false);
    policyNoticeRef.current?.close();
  }

  function openCookieSettings() {
    setPendingCookiePreferences(cookiePreferences);
    setEditingCookieSettings(true);
    const policyNotice = policyNoticeRef.current;
    if (policyNotice && !policyNotice.open) policyNotice.showModal();
  }

  return (
    <>
      <dialog
        ref={policyNoticeRef}
        className="policy-notice-dialog"
        aria-labelledby="policy-notice-title"
      >
        {!editingCookieSettings ? (
          <>
            <p className="eyebrow">YOUR PRIVACY MATTERS</p>
            <h2 id="policy-notice-title">Cookie &amp; privacy notice</h2>
            <p>
              Essential storage keeps booking accounts working. We do not currently run analytics or advertising cookies. Choose whether to allow these optional categories, and read our
              <a href="./cookie-policy.html"> Cookie Policy</a> and <a href="./privacy-policy.html">Privacy Policy</a>.
            </p>
            <div className="policy-notice-actions">
              <button className="button button-primary cookie-choice-button" type="button" onClick={() => saveCookiePreferences({ analytics: true, marketing: true })}>Accept all</button>
              <button className="button button-primary cookie-choice-button" type="button" onClick={() => setEditingCookieSettings(true)}>Edit cookie settings</button>
              <button className="button button-primary cookie-choice-button" type="button" onClick={() => saveCookiePreferences(defaultCookiePreferences)}>Essential only</button>
            </div>
            <p className="policy-notice-note">This notice appears each time you open the booking system. Saved settings do not hide it.</p>
          </>
        ) : (
          <>
            <p className="eyebrow">YOUR CHOICES</p>
            <h2 id="policy-notice-title">Edit cookie settings</h2>
            <p>Essential storage is always on. Analytics and marketing technologies are not currently active; these choices are saved for your preferences.</p>
            <div className="cookie-setting-row">
              <div><h3>Essential storage</h3><p>Required for sign-in and core service functions.</p></div>
              <span className="cookie-essential-label">Always on</span>
            </div>
            <div className="cookie-setting-row">
              <div><h3>Analytics</h3><p>Helps measure how the service is used.</p></div>
              <div className="cookie-toggle-group" role="group" aria-label="Analytics setting">
                <button className="button button-primary cookie-choice-button cookie-toggle-button" type="button" aria-pressed={pendingCookiePreferences.analytics} onClick={() => updateCookiePreference('analytics', true)}>On</button>
                <button className="button button-primary cookie-choice-button cookie-toggle-button" type="button" aria-pressed={!pendingCookiePreferences.analytics} onClick={() => updateCookiePreference('analytics', false)}>Off</button>
              </div>
            </div>
            <div className="cookie-setting-row">
              <div><h3>Marketing</h3><p>Would be used for advertising or campaign measurement.</p></div>
              <div className="cookie-toggle-group" role="group" aria-label="Marketing setting">
                <button className="button button-primary cookie-choice-button cookie-toggle-button" type="button" aria-pressed={pendingCookiePreferences.marketing} onClick={() => updateCookiePreference('marketing', true)}>On</button>
                <button className="button button-primary cookie-choice-button cookie-toggle-button" type="button" aria-pressed={!pendingCookiePreferences.marketing} onClick={() => updateCookiePreference('marketing', false)}>Off</button>
              </div>
            </div>
            {cookiePreferenceError && <p className="cookie-settings-error" role="alert">{cookiePreferenceError}</p>}
            <div className="policy-notice-actions">
              <button className="button button-primary cookie-choice-button" type="button" onClick={() => saveCookiePreferences(pendingCookiePreferences)}>Save settings</button>
              <button className="button button-primary cookie-choice-button" type="button" onClick={() => setEditingCookieSettings(false)}>Back</button>
            </div>
          </>
        )}
      </dialog>
      <button className="button button-primary cookie-settings-tab" type="button" onClick={openCookieSettings}>Cookie settings</button>
      {showAuth && (
        <AuthPage recoveryMode={recoveryMode} onAuthenticated={finishAuthentication} />
      )}
      <div className="app-shell" hidden={showAuth}>
      <aside className={`sidebar ${mobileMenu ? 'sidebar-open' : ''}`}>
        <div className="brand-lockup">
          <div className="brand-mark">CZ</div>
          <div>
            <div className="brand-name">CHILL ZONE</div>
            <div className="brand-caption">CAR WASH & MORE</div>
          </div>
          <button
            className="icon-button close-menu"
            onClick={() => setMobileMenu(false)}
            aria-label="Close menu"
          >
            <X size={19} />
          </button>
        </div>
        <div className="sidebar-label">YOUR SPACE</div>
        <nav className="side-nav">
          {navItems.map(item => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                className={`nav-item ${tab === item.id ? 'active' : ''}`}
                onClick={() => openTab(item.id)}
              >
                <Icon size={18} />
                <span>{item.label}</span>
                {item.id === 'track' && confirmed && (
                  <span className="nav-dot" />
                )}
              </button>
            );
          })}
        </nav>
        <div className="sidebar-bottom">
          <div className="help-card">
            <div className="help-icon">
              <ShieldCheck size={18} />
            </div>
            <strong>Need a hand?</strong>
            <p>We're here to help with your visit.</p>
            <button
              onClick={() =>
                showNotice(
                  'Demo: support contact details will be added before launch.'
                )
              }
            >
              Get support <ArrowRight size={14} />
            </button>
          </div>
          <div className="powered">
            A digital experience by <strong>ACC</strong>
          </div>
        </div>
      </aside>

      {mobileMenu && (
        <button
          className="mobile-scrim"
          aria-label="Close navigation"
          onClick={() => setMobileMenu(false)}
        />
      )}

      <main className="main-area">
        <header className="topbar">
          <button
            className="icon-button mobile-menu-button"
            onClick={() => setMobileMenu(true)}
            aria-label="Open menu"
          >
            <Menu size={21} />
          </button>
          <div className="breadcrumb">
            MY CHILL ZONE <span>/</span>{' '}
            <strong>
              {navItems.find(item => item.id === tab)?.label.toUpperCase()}
            </strong>
          </div>
          <div className="top-actions">
            <button
              className="location-pill"
              onClick={() => showNotice('Chill Zone · Ga-Rankuwa, Gauteng')}
            >
              <MapPin size={15} /> Ga-Rankuwa
            </button>
            <button
              className="icon-button notification-button"
              onClick={() => showNotice('You’re all caught up.')}
              aria-label="Notifications"
            >
              <Bell size={18} />
              <i />
            </button>
            <button
              className="avatar"
              onClick={() => openTab('account')}
              aria-label="Open account"
            >
              {session?.user.email?.slice(0, 1).toUpperCase() || 'T'}
            </button>
          </div>
        </header>

        <div className="content-wrap">
          {tab === 'home' && (
            <section className="page-content">
              <div className="welcome-row">
                <div>
                  <div className="eyebrow">YOUR CAR. OUR CARE.</div>
                  <h1>
                    Good day, <em>there.</em>
                  </h1>
                  <p className="subheading">
                    A little care goes a long way. What can we do for your ride?
                  </p>
                </div>
                <div className="weather-chip">
                  <Sparkles size={16} /> Make today a clean start
                </div>
              </div>

              <div className="hero-card">
                <div className="hero-copy">
                  <span className="hero-kicker">THE CHILL ZONE EXPERIENCE</span>
                  <h2>
                    Come in dusty.
                    <br />
                    <em>Leave feeling fresh.</em>
                  </h2>
                  <p>
                    Book your wash, skip the guesswork and earn rewards every
                    time you visit.
                  </p>
                  <button
                    className="button button-light"
                    onClick={() => openTab('book')}
                  >
                    Book your wash <ArrowRight size={17} />
                  </button>
                </div>
                <div className="hero-art" aria-hidden="true">
                  <div className="sun-orbit orbit-one" />
                  <div className="sun-orbit orbit-two" />
                  <div className="hero-sun" />
                  <div className="hero-car">
                    <div className="car-window" />
                    <div className="car-wheel wheel-one" />
                    <div className="car-wheel wheel-two" />
                  </div>
                  <div className="hero-spark spark-one">✳</div>
                  <div className="hero-spark spark-two">✦</div>
                </div>
                <div className="hero-index">
                  01 <span>—</span> A BETTER WAY TO WASH
                </div>
              </div>

              <div className="section-heading">
                <div>
                  <div className="eyebrow">PLAN YOUR VISIT</div>
                  <h2>At a glance</h2>
                </div>
                <button className="text-link" onClick={() => openTab('track')}>
                  View your wash <ArrowRight size={15} />
                </button>
              </div>
              <div className="overview-grid">
                <div className="info-card queue-card">
                  <div className="card-topline">
                    <span className="card-icon aqua">
                      <Clock3 size={18} />
                    </span>
                    <span className="live-label">
                      <i /> LIVE ESTIMATE
                    </span>
                  </div>
                  <div className="metric">
                    ~20 <small>min</small>
                  </div>
                  <p>Estimated wait right now</p>
                  <div className="queue-footer">
                    <span>2 bays available</span>
                    <span className="status-good">Moderate traffic</span>
                  </div>
                </div>
                <div className="info-card reward-summary">
                  <div className="card-topline">
                    <span className="card-icon peach">
                      <Gift size={18} />
                    </span>
                    <button
                      className="mini-arrow"
                      onClick={() => openTab('rewards')}
                    >
                      <ArrowRight size={17} />
                    </button>
                  </div>
                  <div className="metric">
                    3 <small>/ 5 stamps</small>
                  </div>
                  <p>Two more washes to your free wash</p>
                  <div className="stamp-track">
                    {[1, 2, 3, 4, 5].map(n => (
                      <span key={n} className={n <= stamps ? 'filled' : ''}>
                        {n <= stamps ? <Check size={13} /> : n}
                      </span>
                    ))}
                  </div>
                </div>
                <div className="info-card visit-summary">
                  <div className="card-topline">
                    <span className="card-icon navy">
                      <CarFront size={18} />
                    </span>
                    <span className="muted-overline">YOUR LAST VISIT</span>
                  </div>
                  <strong className="visit-title">Standard Wash</strong>
                  <p>18 November 2026 · Toyota Corolla</p>
                  <button
                    className="text-link"
                    onClick={() => {
                      setSelectedPackage('standard');
                      openTab('book');
                    }}
                  >
                    Book again <ArrowRight size={14} />
                  </button>
                </div>
              </div>

              <div className="section-heading services-heading">
                <div>
                  <div className="eyebrow">
                    A LITTLE SOMETHING FOR EVERY RIDE
                  </div>
                  <h2>Find your fresh</h2>
                </div>
                <button className="text-link" onClick={() => openTab('book')}>
                  All services <ArrowRight size={15} />
                </button>
              </div>
              <div className="service-grid">
                <button
                  className="service-tile service-express"
                  onClick={() => {
                    setSelectedPackage('express');
                    openTab('book');
                  }}
                >
                  <span className="service-number">01 / QUICK REFRESH</span>
                  <div className="service-illustration">
                    <CarFront size={43} />
                    <span>✦</span>
                  </div>
                  <strong>Express Exterior</strong>
                  <span className="service-meta">
                    20–25 min <b>·</b> From R60
                  </span>
                  <span className="service-arrow">
                    <ArrowRight size={17} />
                  </span>
                </button>
                <button
                  className="service-tile service-standard"
                  onClick={() => {
                    setSelectedPackage('standard');
                    openTab('book');
                  }}
                >
                  <span className="service-number">
                    02 / EVERYDAY FAVOURITE
                  </span>
                  <div className="service-illustration">
                    <Sparkles size={40} />
                    <span>✳</span>
                  </div>
                  <strong>Standard Wash</strong>
                  <span className="service-meta">
                    30–35 min <b>·</b> From R90
                  </span>
                  <span className="service-arrow">
                    <ArrowRight size={17} />
                  </span>
                </button>
                <button
                  className="service-tile service-full"
                  onClick={() => {
                    setSelectedPackage('full');
                    openTab('book');
                  }}
                >
                  <span className="service-number">
                    03 / THE FULL TREATMENT
                  </span>
                  <div className="service-illustration">
                    <CarFront size={43} />
                    <span>✦</span>
                  </div>
                  <strong>Full Valet</strong>
                  <span className="service-meta">
                    45–60 min <b>·</b> From R180
                  </span>
                  <span className="service-arrow">
                    <ArrowRight size={17} />
                  </span>
                </button>
              </div>
            </section>
          )}

          {tab === 'book' && (
            <section className="page-content narrow-content">
              <div className="eyebrow">MAKE IT A CLEAN DAY</div>
              <h1>
                Book your <em>wash.</em>
              </h1>
              <p className="subheading">
                Choose your service and a preferred arrival time. It only takes
                a moment.
              </p>
              {confirmed && (
                <div className="inline-success">
                  <Check size={17} /> Booking {bookingReference} is saved to your account. You can submit another below.
                </div>
              )}
              {bookingError && <div className="booking-submit-error" role="alert">{bookingError}</div>}
              <div className="booking-layout">
                <div className="booking-main">
                  <div className="form-section">
                    <div className="form-heading">
                      <span>01</span>
                      <div>
                        <h3>Choose your wash</h3>
                        <p>Pick the care your car needs today.</p>
                      </div>
                    </div>
                    <div className="package-list">
                      {packages.map(item => (
                        <button
                          key={item.id}
                          className={`package-option ${selectedPackage === item.id ? 'selected' : ''}`}
                          onClick={() => setSelectedPackage(item.id)}
                        >
                          <span className="package-radio">
                            {selectedPackage === item.id && <i />}
                          </span>
                          <span className="package-info">
                            <strong>
                              {item.name}{' '}
                              {item.tag && (
                                <b className="popular-tag">{item.tag}</b>
                              )}
                            </strong>
                            <small>{item.description}</small>
                            <small className="duration">
                              <Clock3 size={12} /> {item.duration}
                            </small>
                          </span>
                          <strong className="package-price">
                            {money(item.price)}
                          </strong>
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="form-section">
                    <div className="form-heading">
                      <span>02</span>
                      <div>
                        <h3>Your vehicle</h3>
                        <p>So we know which ride to look after.</p>
                      </div>
                    </div>
                    <div className="field-grid">
                      <label>
                        Vehicle name or model
                        <input
                          value={vehicle}
                          onChange={e => setVehicle(e.target.value)}
                          placeholder="e.g. Toyota Corolla"
                        />
                      </label>
                      <label>
                        Registration number
                        <input
                          value={registration}
                          onChange={e =>
                            setRegistration(e.target.value.toUpperCase())
                          }
                          placeholder="e.g. GP 123 456"
                        />
                      </label>
                    </div>
                  </div>
                  <div className="form-section">
                    <div className="form-heading">
                      <span>03</span>
                      <div>
                        <h3>When works for you?</h3>
                        <p>Select your preferred arrival window.</p>
                      </div>
                    </div>
                    <div className="field-grid">
                      <label>
                        Visit day
                        <select
                          value={date}
                          onChange={e => setDate(e.target.value)}
                        >
                          <option>Today</option>
                          <option>Tomorrow</option>
                          <option>Friday</option>
                          <option>Saturday</option>
                        </select>
                      </label>
                      <label>
                        Arrival time
                        <select
                          value={time}
                          onChange={e => setTime(e.target.value)}
                        >
                          {[
                            '09:00',
                            '09:30',
                            '10:00',
                            '10:30',
                            '11:00',
                            '11:30',
                            '12:00',
                            '13:00',
                            '14:00',
                            '15:00',
                          ].map(t => (
                            <option key={t}>{t}</option>
                          ))}
                        </select>
                      </label>
                    </div>
                    <div className="field-note">
                      <Clock3 size={15} /> Arrival times are preferred windows,
                      not guaranteed bay start times.
                    </div>
                  </div>
                  <div className="form-section">
                    <div className="form-heading">
                      <span>04</span>
                      <div>
                        <h3>Make the wait better</h3>
                        <p>Something to enjoy while we care for your car.</p>
                      </div>
                    </div>
                    <button
                      className={`addon-option ${refreshment ? 'selected' : ''}`}
                      onClick={() => setRefreshment(!refreshment)}
                    >
                      <span className="addon-icon">
                        <Utensils size={21} />
                      </span>
                      <span className="addon-copy">
                        <strong>Refreshment combo</strong>
                        <small>A little bite and a cool drink.</small>
                      </span>
                      <strong>+R35</strong>
                      <span className="addon-check">
                        {refreshment ? <Check size={15} /> : <Plus size={15} />}
                      </span>
                    </button>
                  </div>
                </div>
                <aside className="booking-summary">
                  <div className="eyebrow">YOUR VISIT</div>
                  <h3>Booking summary</h3>
                  <div className="summary-service">
                    <div className="summary-icon">
                      <CarFront size={23} />
                    </div>
                    <div>
                      <strong>{currentPackage.name}</strong>
                      <small>{currentPackage.duration}</small>
                    </div>
                  </div>
                  <div className="summary-line">
                    <span>Wash package</span>
                    <strong>{money(currentPackage.price)}</strong>
                  </div>
                  {refreshment && (
                    <div className="summary-line">
                      <span>Refreshment combo</span>
                      <strong>R35</strong>
                    </div>
                  )}
                  <div className="summary-total">
                    <span>Estimated total</span>
                    <strong>{money(total)}</strong>
                  </div>
                  <button
                    className="button button-primary full-button"
                    onClick={confirmBooking}
                    disabled={bookingSubmitting}
                  >
                    {bookingSubmitting ? 'Submitting…' : 'Submit booking'} <ArrowRight size={16} />
                  </button>
                  <div className="demo-note">
                    <ShieldCheck size={15} /> Booking details are saved to your account. No payment will be taken.
                  </div>
                  <div className="summary-location">
                    <MapPin size={15} /> Chill Zone · Ga-Rankuwa
                  </div>
                </aside>
              </div>
            </section>
          )}

          {tab === 'track' && (
            <section className="page-content narrow-content">
              <div className="eyebrow">YOUR VISIT, WITHOUT THE GUESSWORK</div>
              <h1>
                Follow your <em>wash.</em>
              </h1>
              <p className="subheading">
                A little visibility makes waiting easier.
              </p>
              <div className="tracking-card">
                <div className="tracking-top">
                  <div>
                    <span className="eyebrow">BOOKING REFERENCE</span>
                    <h2>{confirmed ? bookingReference : 'CZ-4821'}</h2>
                  </div>
                  <span className="demo-status">
                    <i /> DEMO STATUS
                  </span>
                </div>
                <div className="tracking-vehicle">
                  <div className="vehicle-badge">
                    <CarFront size={30} />
                  </div>
                  <div>
                    <strong>{confirmed ? vehicle : 'Toyota Corolla'}</strong>
                    <small>
                      {confirmed ? registration : 'GP 123 456'} ·{' '}
                      {confirmed ? currentPackage.name : 'Standard Wash'}
                    </small>
                  </div>
                  <span className="vehicle-date">
                    {confirmed ? date : '18 Nov 2026'}
                  </span>
                </div>
                <div className="journey">
                  <div className="journey-step done">
                    <span>
                      <Check size={15} />
                    </span>
                    <div>
                      <strong>Booking received</strong>
                      <small>Your visit is on our list.</small>
                    </div>
                    <time>09:45</time>
                  </div>
                  <div className="journey-step done">
                    <span>
                      <Check size={15} />
                    </span>
                    <div>
                      <strong>Arrived at Chill Zone</strong>
                      <small>Check-in completed.</small>
                    </div>
                    <time>10:02</time>
                  </div>
                  <div className={`journey-step ${confirmed ? 'current' : ''}`}>
                    <span>{confirmed ? <i /> : '3'}</span>
                    <div>
                      <strong>Waiting for a bay</strong>
                      <small>
                        {confirmed
                          ? 'You are in the queue.'
                          : 'Your next step will appear here.'}
                      </small>
                    </div>
                    <time>{confirmed ? 'NOW' : '—'}</time>
                  </div>
                  <div className="journey-step pending">
                    <span>4</span>
                    <div>
                      <strong>Wash in progress</strong>
                      <small>We’ll let you know when we start.</small>
                    </div>
                  </div>
                  <div className="journey-step pending">
                    <span>5</span>
                    <div>
                      <strong>Ready for collection</strong>
                      <small>Time to enjoy that fresh finish.</small>
                    </div>
                  </div>
                </div>
                <div className="tracking-footer">
                  <div>
                    <Clock3 size={17} />
                    <span>
                      <strong>Estimated wait</strong>
                      <small>About 20 minutes · Demo estimate</small>
                    </span>
                  </div>
                  <button
                    className="text-link"
                    onClick={() =>
                      showNotice(
                        'Demo: booking support will be connected before launch.'
                      )
                    }
                  >
                    Need help?
                  </button>
                </div>
              </div>
              <div className="tracking-tip">
                <Sparkles size={19} />
                <div>
                  <strong>Good things are on the way.</strong>
                  <p>
                    Once connected to the live system, each step will update as
                    your vehicle moves through the wash.
                  </p>
                </div>
              </div>
            </section>
          )}

          {tab === 'rewards' && (
            <section className="page-content narrow-content">
              <div className="eyebrow">GOOD VISITS COME BACK AROUND</div>
              <h1>
                Your little <em>perks.</em>
              </h1>
              <p className="subheading">
                Every eligible wash brings you closer to a reward.
              </p>
              <div className="loyalty-card">
                <div className="loyalty-top">
                  <div>
                    <span>CHILL ZONE REWARDS</span>
                    <h2>Wash. Earn. Repeat.</h2>
                  </div>
                  <Gift size={34} />
                </div>
                <div className="loyalty-count">
                  <strong>{stamps}</strong>
                  <span>/ 5 washes</span>
                </div>
                <div className="big-stamps">
                  {[1, 2, 3, 4, 5].map(n => (
                    <div className={n <= stamps ? 'earned' : ''} key={n}>
                      {n <= stamps ? <Check size={21} /> : <span>{n}</span>}
                    </div>
                  ))}
                </div>
                <div className="loyalty-bottom">
                  <span>
                    {5 - stamps} more {5 - stamps === 1 ? 'wash' : 'washes'}{' '}
                    until your reward
                  </span>
                  <span>01 / 01</span>
                </div>
              </div>
              <div className="reward-detail">
                <div className="reward-gift">
                  <Gift size={24} />
                </div>
                <div className="reward-copy">
                  <span className="eyebrow">YOUR NEXT REWARD</span>
                  <h3>One free Standard Wash</h3>
                  <p>
                    Complete five eligible paid washes to unlock your reward.
                  </p>
                  <span className="reward-terms">
                    Reward rules shown for preview; final terms set by Chill
                    Zone.
                  </span>
                </div>
                <span className="locked-pill">
                  <ShieldCheck size={13} /> LOCKED
                </span>
              </div>
              <div className="section-heading">
                <div>
                  <div className="eyebrow">YOUR ACTIVITY</div>
                  <h2>Recent stamps</h2>
                </div>
              </div>
              <div className="activity-list">
                <div>
                  <span className="activity-check">
                    <Check size={14} />
                  </span>
                  <span>
                    <strong>Standard Wash</strong>
                    <small>18 November 2026</small>
                  </span>
                  <b>+1 stamp</b>
                </div>
                <div>
                  <span className="activity-check">
                    <Check size={14} />
                  </span>
                  <span>
                    <strong>Express Exterior</strong>
                    <small>04 November 2026</small>
                  </span>
                  <b>+1 stamp</b>
                </div>
                <div>
                  <span className="activity-check">
                    <Check size={14} />
                  </span>
                  <span>
                    <strong>Full Valet</strong>
                    <small>21 October 2026</small>
                  </span>
                  <b>+1 stamp</b>
                </div>
              </div>
            </section>
          )}

          {tab === 'account' && (
            <section className="page-content narrow-content">
              <div className="eyebrow">ACCOUNT SETTINGS</div>
              <h1>
                Your <em>settings.</em>
              </h1>
              <p className="subheading">Manage your booking account and sign-in details.</p>
              <div className="profile-card">
                <div className="profile-avatar">{session?.user.email?.slice(0, 1).toUpperCase() || 'C'}</div>
                <div>
                  <h2>Your Chill Zone account</h2>
                  <p>{session?.user.email}</p>
                </div>
                <span className="verified-label">
                  <ShieldCheck size={14} /> SIGNED IN
                </span>
                <button className="profile-signout" onClick={signOut}>
                  <LogOut size={15} /> Sign out
                </button>
              </div>
              <div className="account-section">
                <h3>Booking access</h3>
                <p>Your customer account can submit wash bookings and view its own booking records.</p>
              </div>

              <div className="account-section account-danger">
                <h3>Delete account</h3>
                <p>Deleting your account permanently removes your profile and all wash bookings linked to it.</p>
                {!deleteAccountOpen ? (
                  <button className="danger-button" onClick={() => setDeleteAccountOpen(true)}>
                    Delete my account
                  </button>
                ) : (
                  <form className="delete-account-form" onSubmit={deleteAccount}>
                    <label>
                      Confirm your password
                      <input
                        type="password"
                        autoComplete="current-password"
                        value={deletePassword}
                        onChange={event => setDeletePassword(event.target.value)}
                        required
                      />
                    </label>
                    {deleteError && <p className="delete-account-error" role="alert">{deleteError}</p>}
                    <div className="delete-account-actions">
                      <button type="button" className="secondary-button" onClick={cancelAccountDeletion} disabled={deleteBusy}>
                        Cancel
                      </button>
                      <button type="submit" className="danger-button" disabled={deleteBusy}>
                        {deleteBusy ? 'Deleting…' : 'Confirm permanent deletion'}
                      </button>
                    </div>
                  </form>
                )}
              </div>
            </section>
          )}
        </div>
        <footer className="footer">
          <span>
            CHILL ZONE <i>·</i> YOUR CAR. OUR CARE.
          </span>
          <span>
            Powered by <strong>Aqua Capricorn Creatives</strong>
          </span>
          <span className="footer-policy-links">
            <a href="./privacy-policy.html">Privacy Policy</a>
            <a href="./cookie-policy.html">Cookie Policy</a>
          </span>
        </footer>
      </main>

      {notice && (
        <div className="toast">
          <Check size={17} />
          {notice}
          <button onClick={() => setNotice('')} aria-label="Dismiss">
            <X size={15} />
          </button>
        </div>
      )}
      <nav className="mobile-bottom-nav">
        {navItems.map(item => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              className={tab === item.id ? 'active' : ''}
              onClick={() => openTab(item.id)}
            >
              <Icon size={19} />
              <span>
                {item.id === 'book'
                  ? 'Book'
                  : item.id === 'track'
                    ? 'Track'
                    : item.id === 'account'
                      ? 'Account'
                      : item.label}
              </span>
            </button>
          );
        })}
      </nav>
      </div>
    </>
  );
}

export default App;
