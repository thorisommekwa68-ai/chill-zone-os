import { useEffect, useMemo, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import {
  Activity,
  ArrowUpRight,
  Banknote,
  Bell,
  CalendarDays,
  CarFront,
  Check,
  ChevronDown,
  Clock3,
  CreditCard,
  LayoutDashboard,
  Menu,
  LogOut,
  Plus,
  Search,
  Settings,
  ShieldCheck,
  Sparkles,
  Users,
  Wallet,
  Waves,
  X,
  CircleCheck,
  Filter,
  ClipboardList,
} from 'lucide-react';
import AuthPage from './AuthPage';
import { supabase } from './supabase';

type Customer = {
  id: number;
  name: string;
  phone: string;
  email: string;
  vehicle: string;
  plate: string;
  visits: number;
};
type Booking = {
  id: string;
  databaseId?: string;
  customer: string;
  phone: string;
  vehicle: string;
  plate: string;
  service: string;
  time: string;
  date?: string;
  source: 'Online' | 'Walk-in';
  payment: 'Paid' | 'Cash due' | 'Unpaid';
  amount: number;
  status: 'Confirmed' | 'In progress' | 'Completed' | 'Waiting' | 'Cancelled';
};
const initialCustomers: Customer[] = [
  {
    id: 1,
    name: 'Lerato Molefe',
    phone: '082 451 9082',
    email: 'lerato@email.com',
    vehicle: 'VW Polo Vivo',
    plate: 'JT 42 LK GP',
    visits: 8,
  },
  {
    id: 2,
    name: 'Kabelo Dlamini',
    phone: '073 220 4418',
    email: 'kabelo@email.com',
    vehicle: 'Toyota Corolla',
    plate: 'FD 19 ZP GP',
    visits: 3,
  },
  {
    id: 3,
    name: 'Amogelang Nkosi',
    phone: '079 662 3105',
    email: 'amo@email.com',
    vehicle: 'Hyundai i20',
    plate: 'KR 88 BN GP',
    visits: 12,
  },
  {
    id: 4,
    name: 'Mpho Mokoena',
    phone: '061 337 8820',
    email: 'mpho@email.com',
    vehicle: 'BMW 1 Series',
    plate: 'GP 55 TR GP',
    visits: 2,
  },
  {
    id: 5,
    name: 'Naledi Seema',
    phone: '084 105 7741',
    email: 'naledi@email.com',
    vehicle: 'Suzuki Swift',
    plate: 'HF 73 MX GP',
    visits: 5,
  },
];
const initialBookings: Booking[] = [
  {
    id: 'CZ-1048',
    customer: 'Lerato Molefe',
    phone: '082 451 9082',
    vehicle: 'VW Polo Vivo',
    plate: 'JT 42 LK GP',
    service: 'Full Valet',
    time: '09:00',
    source: 'Online',
    payment: 'Paid',
    amount: 180,
    status: 'In progress',
  },
  {
    id: 'CZ-1049',
    customer: 'Kabelo Dlamini',
    phone: '073 220 4418',
    vehicle: 'Toyota Corolla',
    plate: 'FD 19 ZP GP',
    service: 'Standard Wash',
    time: '09:30',
    source: 'Online',
    payment: 'Paid',
    amount: 90,
    status: 'Waiting',
  },
  {
    id: 'CZ-1050',
    customer: 'Amogelang Nkosi',
    phone: '079 662 3105',
    vehicle: 'Hyundai i20',
    plate: 'KR 88 BN GP',
    service: 'Premium Detail',
    time: '10:00',
    source: 'Online',
    payment: 'Paid',
    amount: 280,
    status: 'Confirmed',
  },
  {
    id: 'CZ-1051',
    customer: 'Walk-in customer',
    phone: '—',
    vehicle: 'Ford Fiesta',
    plate: 'LP 11 KD GP',
    service: 'Express Exterior',
    time: '10:15',
    source: 'Walk-in',
    payment: 'Cash due',
    amount: 60,
    status: 'Waiting',
  },
  {
    id: 'CZ-1052',
    customer: 'Mpho Mokoena',
    phone: '061 337 8820',
    vehicle: 'BMW 1 Series',
    plate: 'GP 55 TR GP',
    service: 'Standard Wash',
    time: '10:30',
    source: 'Online',
    payment: 'Paid',
    amount: 90,
    status: 'Completed',
  },
];
const demoBookingIds = new Set(initialBookings.map(booking => booking.id));
const services = [
  {
    name: 'Express Exterior',
    detail: 'Exterior wash and dry',
    price: 60,
    duration: '20 min',
  },
  {
    name: 'Standard Wash',
    detail: 'Exterior + interior vacuum',
    price: 90,
    duration: '35 min',
  },
  {
    name: 'Full Valet',
    detail: 'Deep interior and exterior clean',
    price: 180,
    duration: '60 min',
  },
  {
    name: 'Premium Detail',
    detail: 'Complete premium detailing',
    price: 280,
    duration: '90 min',
  },
];
const money = (n: number) => 'R' + n.toLocaleString('en-ZA');
const serviceNames: Record<string, string> = {
  express: 'Express Exterior',
  standard: 'Standard Wash',
  full: 'Full Valet',
  premium: 'Premium Detail',
};
const bookingStatuses: Record<string, Booking['status']> = {
  received: 'Confirmed',
  confirmed: 'Confirmed',
  waiting: 'Waiting',
  in_progress: 'In progress',
  completed: 'Completed',
  cancelled: 'Cancelled',
};
const localDate = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
function App() {
  const [authSession, setAuthSession] = useState<Session | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [profileRole, setProfileRole] = useState<string | null>(null);
  const [roleLoading, setRoleLoading] = useState(false);
  const [recoveryMode, setRecoveryMode] = useState(false);
  const [authError, setAuthError] = useState('');
  const [page, setPage] = useState('Overview');
  const [bookings, setBookings] = useState(initialBookings);
  const [customers, setCustomers] = useState(initialCustomers);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('All');
  const [showWalkin, setShowWalkin] = useState(false);
  const [showCustomer, setShowCustomer] = useState(false);
  const [notice, setNotice] = useState('');
  const [walkin, setWalkin] = useState({
    name: '',
    phone: '',
    vehicle: '',
    plate: '',
    service: 'Standard Wash',
    payment: 'Cash',
  });
  const [customer, setCustomer] = useState({
    name: '',
    phone: '',
    email: '',
    vehicle: '',
    plate: '',
  });
  const [mobileMenu, setMobileMenu] = useState(false);
  const [reportDate, setReportDate] = useState(localDate());

  useEffect(() => {
    if (!supabase) {
      setAuthLoading(false);
      return;
    }

    let active = true;
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, nextSession) => {
      if (!active) return;
      setAuthSession(nextSession);
      if (event === 'PASSWORD_RECOVERY') setRecoveryMode(true);
    });

    void supabase.auth.getSession().then(({ data: { session } }) => {
      if (!active) return;
      setAuthSession(session);
      setAuthLoading(false);
    }).catch(() => {
      if (!active) return;
      setAuthSession(null);
      setAuthLoading(false);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (authLoading) return;
    const client = supabase;
    if (!authSession || !client) {
      setProfileRole(null);
      setRoleLoading(false);
      return;
    }

    let active = true;
    setRoleLoading(true);
    setAuthError('');
    void (async () => {
      try {
        const { data, error } = await client
          .from('profiles')
          .select('role')
          .eq('id', authSession.user.id)
          .maybeSingle();
        if (!active) return;
        setRoleLoading(false);
        if (error) {
          setProfileRole(null);
          setRecoveryMode(false);
          setAuthError('We could not verify admin access. Check the Supabase migration and profile access policies.');
          void client.auth.signOut();
        } else if (!['admin', 'super_admin'].includes(data?.role || '')) {
          setProfileRole(null);
          setRecoveryMode(false);
          setAuthError('This account is not enabled for admin access. Ask the project owner to assign the admin role.');
          void client.auth.signOut();
        } else {
          setProfileRole(data?.role ?? null);
        }
      } catch {
        if (!active) return;
        setRoleLoading(false);
        setProfileRole(null);
        setRecoveryMode(false);
        setAuthError('We could not verify admin access. Check your Supabase connection and profile access policies.');
        void client.auth.signOut();
      }
    })();

    return () => {
      active = false;
    };
  }, [authLoading, authSession?.user.id]);

  useEffect(() => {
    const client = supabase;
    if (
      authLoading ||
      !authSession ||
      !client ||
      !['admin', 'super_admin'].includes(profileRole || '')
    ) return;

    let active = true;
    void (async () => {
      const { data, error } = await client
        .from('bookings')
        .select('id, service_slug, vehicle_name, registration_number, preferred_date, preferred_time, total_amount, status, profiles(full_name)')
        .order('preferred_date', { ascending: true })
        .order('preferred_time', { ascending: true });

      if (!active) return;
      if (error) {
        console.error('Unable to load Supabase bookings:', error.message);
        return;
      }

      const liveBookings: Booking[] = (data || []).map(row => ({
        id: `CZ-${row.id.slice(0, 8).toUpperCase()}`,
        databaseId: row.id,
        customer: row.profiles?.full_name || 'Customer',
        phone: '—',
        vehicle: row.vehicle_name,
        plate: row.registration_number,
        service: serviceNames[row.service_slug] || row.service_slug,
        time: row.preferred_time.slice(0, 5),
        date: row.preferred_date,
        source: 'Online',
        payment: 'Unpaid',
        amount: Number(row.total_amount),
        status: bookingStatuses[row.status] || 'Confirmed',
      }));

      setBookings(previous => [
        ...liveBookings,
        ...previous.filter(booking => !demoBookingIds.has(booking.id)),
      ]);
    })();

    return () => {
      active = false;
    };
  }, [authLoading, authSession?.user.id, profileRole]);

  const active = bookings.filter(
    b =>
      b.status === 'Waiting' ||
      b.status === 'Confirmed' ||
      b.status === 'In progress'
  ).length;
  const revenue = bookings
    .filter(b => b.payment === 'Paid')
    .reduce((s, b) => s + b.amount, 0);
  const reportBookings = bookings.filter(b => (b.date || localDate()) === reportDate);
  const walkinCount = reportBookings.filter(b => b.source === 'Walk-in').length;
  const digitalCount = reportBookings.filter(b => b.source === 'Online').length;
  const reportTotal = reportBookings.length;
  const walkinShare = reportTotal ? Math.round((walkinCount / reportTotal) * 100) : 0;
  const digitalShare = reportTotal ? Math.round((digitalCount / reportTotal) * 100) : 0;
  const filtered = useMemo(
    () =>
      bookings.filter(
        b =>
          (filter === 'All' || b.source === filter || b.status === filter) &&
          [b.id, b.customer, b.plate, b.vehicle, b.service]
            .join(' ')
            .toLowerCase()
            .includes(search.toLowerCase())
      ),
    [bookings, filter, search]
  );
  const nav = [
    { label: 'Overview', icon: LayoutDashboard },
    { label: 'Bookings & queue', icon: CalendarDays },
    { label: 'Customers', icon: Users },
    { label: 'Services', icon: Waves },
    { label: 'Reports', icon: Activity },
  ];
  const flash = (message: string) => {
    setNotice(message);
    window.setTimeout(() => setNotice(''), 3200);
  };
  const updateBooking = async (id: string, patch: Partial<Booking>) => {
    const booking = bookings.find(item => item.id === id);
    if (!booking) return;

    if (booking.databaseId && patch.status && supabase) {
      const statusToDatabase: Record<Booking['status'], string> = {
        Confirmed: 'confirmed',
        Waiting: 'waiting',
        'In progress': 'in_progress',
        Completed: 'completed',
        Cancelled: 'cancelled',
      };
      const { error } = await supabase
        .from('bookings')
        .update({ status: statusToDatabase[patch.status] })
        .eq('id', booking.databaseId);
      if (error) {
        flash('The booking status could not be saved. Please retry.');
        return;
      }
    }

    setBookings(prev => prev.map(item => (item.id === id ? { ...item, ...patch } : item)));
  };
  const addWalkin = () => {
    if (!walkin.name.trim() || !walkin.vehicle.trim() || !walkin.plate.trim()) {
      flash('Add the customer name, vehicle and registration first.');
      return;
    }
    const service = services.find(s => s.name === walkin.service)!;
    const id =
      'CZ-' + (1053 + bookings.length - initialBookings.length).toString();
    const newBooking: Booking = {
      id,
      customer: walkin.name,
      phone: walkin.phone || '—',
      vehicle: walkin.vehicle,
      plate: walkin.plate.toUpperCase(),
      service: service.name,
      time: new Date().toLocaleTimeString('en-ZA', {
        hour: '2-digit',
        minute: '2-digit',
      }),
      date: localDate(),
      source: 'Walk-in',
      payment: walkin.payment === 'Cash' ? 'Paid' : 'Unpaid',
      amount: service.price,
      status: 'Waiting',
    };
    setBookings(prev => [newBooking, ...prev]);
    if (!customers.some(c => c.phone && c.phone === walkin.phone))
      setCustomers(prev => [
        {
          id: Date.now(),
          name: walkin.name,
          phone: walkin.phone,
          email: '',
          vehicle: walkin.vehicle,
          plate: walkin.plate.toUpperCase(),
          visits: 1,
        },
        ...prev,
      ]);
    setShowWalkin(false);
    setWalkin({
      name: '',
      phone: '',
      vehicle: '',
      plate: '',
      service: 'Standard Wash',
      payment: 'Cash',
    });
    setPage('Bookings & queue');
    flash('Walk-in added to the queue.');
  };
  const addCustomer = () => {
    if (!customer.name.trim() || !customer.phone.trim()) {
      flash('Customer name and phone number are required.');
      return;
    }
    setCustomers(prev => [{ id: Date.now(), ...customer, visits: 0 }, ...prev]);
    setShowCustomer(false);
    setCustomer({ name: '', phone: '', email: '', vehicle: '', plate: '' });
    flash('Customer profile created.');
  };
  const statusClass = (s: string) => s.toLowerCase().replace(' ', '-');

  async function finishAuthentication() {
    if (!supabase) return;
    const { data: { session } } = await supabase.auth.getSession();
    setAuthSession(session);
    setRecoveryMode(false);
  }

  async function signOut() {
    if (supabase) await supabase.auth.signOut();
    setProfileRole(null);
    setAuthError('');
  }

  if (authLoading || (authSession && roleLoading)) {
    return (
      <main className="auth-page admin-auth-page">
        <section className="auth-card auth-loading-card" aria-live="polite">
          <span className="auth-brand-mark"><Waves size={20} /></span>
          <p className="auth-eyebrow">TEAM ACCESS</p>
          <h1>Checking your access…</h1>
          <p className="auth-intro">Verifying your Chill Zone operations account.</p>
        </section>
      </main>
    );
  }

  if (!authSession || !['admin', 'super_admin'].includes(profileRole || '') || recoveryMode) {
    return <AuthPage recoveryMode={recoveryMode} accessMessage={authError} onAuthenticated={finishAuthentication} />;
  }

  return (
    <div className="shell">
      <aside className={mobileMenu ? 'sidebar open' : 'sidebar'}>
        <div className="brand">
          <div className="brandmark">
            <Waves size={22} />
          </div>
          <div>
            <b>CHILL ZONE</b>
            <span>CAR WASH · OPERATIONS</span>
          </div>
          <button className="close-menu" onClick={() => setMobileMenu(false)}>
            <X size={18} />
          </button>
        </div>
        <div className="branch">
          <span className="online-dot" /> Main branch <ChevronDown size={14} />
        </div>
        <div className="nav-label">WORKSPACE</div>
        <nav>
          {nav.map(item => (
            <button
              key={item.label}
              className={page === item.label ? 'nav-item selected' : 'nav-item'}
              onClick={() => {
                setPage(item.label);
                setMobileMenu(false);
              }}
            >
              <item.icon size={18} />
              {item.label}
              {item.label === 'Bookings & queue' && (
                <span className="nav-count">{active}</span>
              )}
            </button>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="support-card">
            <Sparkles size={17} />
            <b>Keep the line moving</b>
            <p>Manage bookings, walk-ins and payments from one place.</p>
          </div>
          <button className="nav-item">
            <Settings size={18} /> Settings
          </button>
          <div className="user-mini">
            <div className="avatar">{authSession.user.email?.slice(0, 2).toUpperCase() || 'CZ'}</div>
            <div>
              <b>{authSession.user.email || 'Admin account'}</b>
              <span>{profileRole === 'super_admin' ? 'Core administrator' : 'Administrator'}</span>
            </div>
            <button className="signout-icon" onClick={signOut} title="Sign out" aria-label="Sign out">
              <LogOut size={17} />
            </button>
          </div>
        </div>
      </aside>
      {mobileMenu && (
        <div className="scrim" onClick={() => setMobileMenu(false)} />
      )}
      <main className="main">
        <header className="topbar">
          <button className="menu-toggle" onClick={() => setMobileMenu(true)}>
            <Menu />
          </button>
          <div className="crumb">
            Chill Zone <span>/</span> <b>{page}</b>
          </div>
          <div className="top-actions">
            <span className="today">
              <span className="online-dot" /> Branch open
            </span>
            <button className="icon-btn" aria-label="Notifications">
              <Bell size={18} />
              <i />
            </button>
            <div className="avatar">CZ</div>
          </div>
        </header>
        <div className="content">
          {page === 'Overview' && (
            <>
              <div className="page-heading">
                <div>
                  <div className="eyebrow">TUESDAY · LIVE OPERATIONS</div>
                  <h1>Good morning, manager.</h1>
                  <p>Here’s what’s happening at your car wash today.</p>
                </div>
                <button className="primary" onClick={() => setShowWalkin(true)}>
                  <Plus size={17} /> Add walk-in
                </button>
              </div>
              <div className="metrics">
                <Metric
                  icon={Wallet}
                  label="Collected today"
                  value={money(revenue)}
                  trend="Payments recorded"
                  positive
                />
                <Metric
                  icon={ClipboardList}
                  label="Active jobs"
                  value={String(active).padStart(2, '0')}
                  trend="Across the wash bay"
                />
                <Metric
                  icon={CalendarDays}
                  label="Today's bookings"
                  value={String(bookings.length).padStart(2, '0')}
                  trend="Online + walk-ins"
                />
                <Metric
                  icon={Users}
                  label="Customers"
                  value={String(customers.length).padStart(2, '0')}
                  trend="Customer profiles"
                />
              </div>
              <div className="dashboard-grid">
                <section className="panel queue-panel">
                  <div className="panel-head">
                    <div>
                      <h2>Live wash queue</h2>
                      <p>Bookings and walk-ins in today's order</p>
                    </div>
                    <button
                      className="text-btn"
                      onClick={() => setPage('Bookings & queue')}
                    >
                      View all <ArrowUpRight size={15} />
                    </button>
                  </div>
                  <div className="queue-summary">
                    <div>
                      <span className="queue-number">{active}</span>
                      <span>vehicles in progress / waiting</span>
                    </div>
                    <div className="queue-legend">
                      <span>
                        <i className="dot teal" /> In progress
                      </span>
                      <span>
                        <i className="dot amber" /> Waiting
                      </span>
                    </div>
                  </div>
                  <div className="booking-list">
                    {bookings
                      .filter(b => b.status !== 'Completed')
                      .slice(0, 4)
                      .map(b => (
                        <div className="booking-row" key={b.id}>
                          <div className="car-icon">
                            <CarFront size={20} />
                          </div>
                          <div className="booking-info">
                            <b>{b.customer}</b>
                            <span>
                              {b.vehicle} · {b.plate}
                            </span>
                          </div>
                          <div className="booking-meta">
                            <b>{b.time}</b>
                            <span>{b.service}</span>
                          </div>
                          <span className={'status ' + statusClass(b.status)}>
                            {b.status}
                          </span>
                        </div>
                      ))}
                  </div>
                </section>
                <section className="panel">
                  <div className="panel-head">
                    <div>
                      <h2>Quick actions</h2>
                      <p>Common front-desk tasks</p>
                    </div>
                  </div>
                  <div className="quick-actions">
                    <button onClick={() => setShowWalkin(true)}>
                      <span className="quick-icon mint">
                        <CarFront />
                      </span>
                      <span>
                        <b>Register walk-in</b>
                        <small>Start a cash or unpaid job</small>
                      </span>
                      <Plus size={17} />
                    </button>
                    <button onClick={() => setShowCustomer(true)}>
                      <span className="quick-icon lilac">
                        <Users />
                      </span>
                      <span>
                        <b>Add customer</b>
                        <small>Create a customer profile</small>
                      </span>
                      <Plus size={17} />
                    </button>
                    <button onClick={() => setPage('Bookings & queue')}>
                      <span className="quick-icon peach">
                        <CalendarDays />
                      </span>
                      <span>
                        <b>Manage bookings</b>
                        <small>Update today's wash queue</small>
                      </span>
                      <ArrowUpRight size={17} />
                    </button>
                  </div>
                </section>
                <section className="panel">
                  <div className="panel-head">
                    <div>
                      <h2>Today's service mix</h2>
                      <p>Jobs currently recorded by service</p>
                    </div>
                  </div>
                  <div className="service-mix">
                    {services.map(s => {
                      const count = bookings.filter(
                        b => b.service === s.name
                      ).length;
                      return (
                        <div className="mix-row" key={s.name}>
                          <div>
                            <b>{s.name}</b>
                            <span>{count} jobs</span>
                          </div>
                          <div className="mix-track">
                            <i
                              style={{
                                width:
                                  Math.max(7, (count / bookings.length) * 100) +
                                  '%',
                              }}
                            />
                          </div>
                          <strong>{money(s.price)}</strong>
                        </div>
                      );
                    })}
                  </div>
                </section>
                <section className="panel cash-panel">
                  <div className="cash-icon">
                    <Banknote size={22} />
                  </div>
                  <div>
                    <h2>Cash desk</h2>
                    <p>
                      Cash walk-ins can be added and marked as paid when the job
                      is registered. Keep cash and online payments
                      distinguishable in the queue.
                    </p>
                    <button
                      className="text-btn"
                      onClick={() => setShowWalkin(true)}
                    >
                      Record a cash customer <ArrowUpRight size={15} />
                    </button>
                  </div>
                </section>
              </div>
            </>
          )}
          {page === 'Bookings & queue' && (
            <>
              <div className="page-heading">
                <div>
                  <div className="eyebrow">FRONT DESK</div>
                  <h1>Bookings & queue</h1>
                  <p>
                    One operational list for online reservations and in-person
                    walk-ins.
                  </p>
                </div>
                <button className="primary" onClick={() => setShowWalkin(true)}>
                  <Plus size={17} /> Add walk-in
                </button>
              </div>
              <div className="metrics compact">
                <Metric
                  icon={CalendarDays}
                  label="All jobs"
                  value={String(bookings.length)}
                />
                <Metric
                  icon={Clock3}
                  label="Waiting / active"
                  value={String(active)}
                />
                <Metric
                  icon={CircleCheck}
                  label="Completed"
                  value={String(
                    bookings.filter(b => b.status === 'Completed').length
                  )}
                />
                <Metric
                  icon={Banknote}
                  label="Cash outstanding"
                  value={money(
                    bookings
                      .filter(
                        b => b.payment === 'Cash due' || b.payment === 'Unpaid'
                      )
                      .reduce((s, b) => s + b.amount, 0)
                  )}
                />
              </div>
              <section className="panel table-panel">
                <div className="table-toolbar">
                  <div className="searchbox">
                    <Search size={17} />
                    <input
                      placeholder="Search customer, reg or booking..."
                      value={search}
                      onChange={e => setSearch(e.target.value)}
                    />
                  </div>
                  <select
                    value={filter}
                    onChange={e => setFilter(e.target.value)}
                  >
                    <option>All</option>
                    <option>Online</option>
                    <option>Walk-in</option>
                    <option>Waiting</option>
                    <option>In progress</option>
                    <option>Completed</option>
                    <option>Cancelled</option>
                  </select>
                  <button
                    className="secondary"
                    onClick={() => {
                      setSearch('');
                      setFilter('All');
                    }}
                  >
                    <Filter size={15} /> Reset
                  </button>
                </div>
                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>JOB / CUSTOMER</th>
                        <th>VEHICLE</th>
                        <th>SERVICE</th>
                        <th>TIME</th>
                        <th>SOURCE</th>
                        <th>PAYMENT</th>
                        <th>STATUS / ACTION</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filtered.map(b => (
                        <tr key={b.id}>
                          <td>
                            <b>{b.customer}</b>
                            <small>
                              {b.id} · {b.phone}
                            </small>
                          </td>
                          <td>
                            {b.vehicle}
                            <small>{b.plate}</small>
                          </td>
                          <td>
                            {b.service}
                            <small>{money(b.amount)}</small>
                          </td>
                          <td>{b.time}</td>
                          <td>
                            <span
                              className={'source ' + b.source.toLowerCase()}
                            >
                              {b.source}
                            </span>
                          </td>
                          <td>
                            <span
                              className={
                                'payment ' +
                                (b.payment === 'Paid' ? 'paid' : 'due')
                              }
                            >
                              {b.payment}
                            </span>
                          </td>
                          <td>
                            <select
                              className="status-select"
                              value={b.status}
                              onChange={e =>
                                updateBooking(b.id, {
                                  status: e.target.value as Booking['status'],
                                })
                              }
                            >
                              <option>Waiting</option>
                              <option>Confirmed</option>
                              <option>In progress</option>
                              <option>Completed</option>
                              <option>Cancelled</option>
                            </select>
                            {b.payment !== 'Paid' && !b.databaseId && (
                              <button
                                className="mark-paid"
                                onClick={() =>
                                  updateBooking(b.id, { payment: 'Paid' })
                                }
                              >
                                Mark paid
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {filtered.length === 0 && (
                    <div className="empty">No bookings match your search.</div>
                  )}
                </div>
              </section>
            </>
          )}
          {page === 'Customers' && (
            <>
              <div className="page-heading">
                <div>
                  <div className="eyebrow">CUSTOMER DIRECTORY</div>
                  <h1>Customers</h1>
                  <p>
                    Manage customer details and vehicle profiles, including cash
                    customers.
                  </p>
                </div>
                <button
                  className="primary"
                  onClick={() => setShowCustomer(true)}
                >
                  <Plus size={17} /> Add customer
                </button>
              </div>
              <section className="panel table-panel">
                <div className="table-toolbar">
                  <div className="searchbox">
                    <Search size={17} />
                    <input
                      placeholder="Search customers or registration..."
                      value={search}
                      onChange={e => setSearch(e.target.value)}
                    />
                  </div>
                  <span className="muted">
                    {customers.length} customer profiles
                  </span>
                </div>
                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>CUSTOMER</th>
                        <th>CONTACT</th>
                        <th>VEHICLE</th>
                        <th>REGISTRATION</th>
                        <th>VISITS</th>
                      </tr>
                    </thead>
                    <tbody>
                      {customers
                        .filter(c =>
                          [c.name, c.phone, c.vehicle, c.plate]
                            .join(' ')
                            .toLowerCase()
                            .includes(search.toLowerCase())
                        )
                        .map(c => (
                          <tr key={c.id}>
                            <td>
                              <b>{c.name}</b>
                              <small>Customer #{String(c.id).slice(-4)}</small>
                            </td>
                            <td>
                              {c.phone}
                              <small>{c.email || 'No email recorded'}</small>
                            </td>
                            <td>{c.vehicle || '—'}</td>
                            <td>{c.plate || '—'}</td>
                            <td>
                              <span className="visit-pill">
                                {c.visits} visits
                              </span>
                            </td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              </section>
            </>
          )}
          {page === 'Services' && (
            <>
              <div className="page-heading">
                <div>
                  <div className="eyebrow">CATALOGUE</div>
                  <h1>Wash services</h1>
                  <p>
                    Service menu and current pricing used when registering jobs.
                  </p>
                </div>
                <span className="demo-tag">DEMO CATALOGUE</span>
              </div>
              <div className="service-cards">
                {services.map((s, i) => (
                  <section className="panel service-card" key={s.name}>
                    <div className="service-card-top">
                      <div className="service-symbol">
                        <Waves />
                      </div>
                      <span className="service-number">0{i + 1}</span>
                    </div>
                    <h2>{s.name}</h2>
                    <p>{s.detail}</p>
                    <div className="service-foot">
                      <strong>{money(s.price)}</strong>
                      <span>
                        <Clock3 size={14} />
                        {s.duration}
                      </span>
                    </div>
                  </section>
                ))}
              </div>
              <div className="info-note">
                <ShieldCheck size={18} />
                <span>
                  Pricing is shown as a demo catalogue. Editing services and
                  synchronising changes to the customer portal will be part of
                  the connected backend phase.
                </span>
              </div>
            </>
          )}
          {page === 'Reports' && (
            <>
              <div className="page-heading">
                <div>
                  <div className="eyebrow">BUSINESS SNAPSHOT</div>
                  <h1>Daily reports</h1>
                  <p>
                    A quick view of the transactions and work recorded in this
                    demo session.
                  </p>
                </div>
                <span className="demo-tag">DAILY CHANNEL REPORT</span>
              </div>
              <section className="panel daily-report-head">
                <div>
                  <span className="eyebrow">REPORTING DATE</span>
                  <h2>Customer arrival breakdown</h2>
                  <p>Compare customers who arrived without a booking against customers who booked digitally in advance.</p>
                </div>
                <label className="report-date">Select day<input type="date" value={reportDate} onChange={e => setReportDate(e.target.value)} /></label>
              </section>
              <div className="channel-cards">
                <div className="channel-card walkin-card"><span>WALK-IN ARRIVALS</span><strong>{walkinCount}</strong><small>{walkinShare}% of recorded arrivals</small><div className="channel-bar"><i style={{width: walkinShare + '%'}} /></div></div>
                <div className="channel-card digital-card"><span>DIGITAL / PRE-BOOKED</span><strong>{digitalCount}</strong><small>{digitalShare}% of recorded arrivals</small><div className="channel-bar"><i style={{width: digitalShare + '%'}} /></div></div>
                <div className="channel-card total-card"><span>TOTAL ARRIVALS</span><strong>{reportTotal}</strong><small>All channels combined</small><div className="channel-bar"><i style={{width: reportTotal ? '100%' : '0%'}} /></div></div>
              </div>
              <div className="metrics">
                <Metric
                  icon={Wallet}
                  label="Recorded revenue"
                  value={money(reportBookings.filter(b => b.payment === 'Paid').reduce((s, b) => s + b.amount, 0))}
                />
                <Metric
                  icon={Banknote}
                  label="Cash collected"
                  value={money(reportBookings.filter(b => b.source === 'Walk-in' && b.payment === 'Paid').reduce((s, b) => s + b.amount, 0))}
                />
                <Metric
                  icon={CreditCard}
                  label="Online paid"
                  value={money(reportBookings.filter(b => b.source === 'Online' && b.payment === 'Paid').reduce((s, b) => s + b.amount, 0))}
                />
                <Metric
                  icon={CarFront}
                  label="Vehicles served"
                  value={String(reportBookings.filter(b => b.status === 'Completed').length)}
                />
              </div>
              <section className="panel report-panel">
                <div className="panel-head">
                  <div>
                    <h2>Transaction breakdown</h2>
                    <p>Payment status for the selected reporting day</p>
                  </div>
                </div>
                {['Paid', 'Cash due', 'Unpaid'].map(p => {
                  const group = reportBookings.filter(b => b.payment === p);
                  return (
                    <div className="report-row" key={p}>
                      <span>{p}</span>
                      <b>{group.length} jobs</b>
                      <strong>
                        {money(group.reduce((s, b) => s + b.amount, 0))}
                      </strong>
                    </div>
                  );
                })}
              </section>
            </>
          )}
          <footer>
            CHILL ZONE OPERATIONS <span>·</span> Admin workspace prototype{' '}
            <span>·</span> All figures are demo data
          </footer>
        </div>
      </main>
      {notice && (
        <div className="toast">
          <CircleCheck size={17} />
          {notice}
        </div>
      )}
      {showWalkin && (
        <div
          className="modal-backdrop"
          onMouseDown={e => {
            if (e.target === e.currentTarget) setShowWalkin(false);
          }}
        >
          <div className="modal">
            <div className="modal-head">
              <div>
                <span className="eyebrow">FRONT DESK · NEW JOB</span>
                <h2>Register a walk-in</h2>
                <p>Add the customer, vehicle and payment method.</p>
              </div>
              <button className="icon-btn" onClick={() => setShowWalkin(false)}>
                <X />
              </button>
            </div>
            <div className="form-grid">
              <label className="full">
                Customer name
                <input
                  value={walkin.name}
                  onChange={e => setWalkin({ ...walkin, name: e.target.value })}
                  placeholder="e.g. Thabo Mokoena"
                />
              </label>
              <label>
                Phone number
                <input
                  value={walkin.phone}
                  onChange={e =>
                    setWalkin({ ...walkin, phone: e.target.value })
                  }
                  placeholder="082 000 0000"
                />
              </label>
              <label>
                Vehicle
                <input
                  value={walkin.vehicle}
                  onChange={e =>
                    setWalkin({ ...walkin, vehicle: e.target.value })
                  }
                  placeholder="e.g. Toyota Yaris"
                />
              </label>
              <label className="full">
                Registration number
                <input
                  value={walkin.plate}
                  onChange={e =>
                    setWalkin({ ...walkin, plate: e.target.value })
                  }
                  placeholder="ABC 123 GP"
                />
              </label>
              <label className="full">
                Wash service
                <select
                  value={walkin.service}
                  onChange={e =>
                    setWalkin({ ...walkin, service: e.target.value })
                  }
                >
                  {services.map(s => (
                    <option key={s.name}>{s.name}</option>
                  ))}
                </select>
              </label>
              <label className="full">
                Payment method
                <select
                  value={walkin.payment}
                  onChange={e =>
                    setWalkin({ ...walkin, payment: e.target.value })
                  }
                >
                  <option>Cash</option>
                  <option>Card / EFT</option>
                  <option>Pay later</option>
                </select>
              </label>
            </div>
            <div className="modal-total">
              <span>Estimated amount</span>
              <b>
                {money(services.find(s => s.name === walkin.service)!.price)}
              </b>
            </div>
            <div className="modal-actions">
              <button
                className="secondary"
                onClick={() => setShowWalkin(false)}
              >
                Cancel
              </button>
              <button className="primary" onClick={addWalkin}>
                Add to queue <ArrowUpRight size={16} />
              </button>
            </div>
            <small className="modal-hint">
              Cash is recorded as paid. Card / EFT and Pay later remain unpaid
              until marked paid.
            </small>
          </div>
        </div>
      )}
      {showCustomer && (
        <div
          className="modal-backdrop"
          onMouseDown={e => {
            if (e.target === e.currentTarget) setShowCustomer(false);
          }}
        >
          <div className="modal">
            <div className="modal-head">
              <div>
                <span className="eyebrow">CUSTOMER DIRECTORY</span>
                <h2>Add customer</h2>
                <p>Create a profile without making a booking.</p>
              </div>
              <button
                className="icon-btn"
                onClick={() => setShowCustomer(false)}
              >
                <X />
              </button>
            </div>
            <div className="form-grid">
              <label className="full">
                Full name
                <input
                  value={customer.name}
                  onChange={e =>
                    setCustomer({ ...customer, name: e.target.value })
                  }
                  placeholder="Customer name"
                />
              </label>
              <label>
                Phone number
                <input
                  value={customer.phone}
                  onChange={e =>
                    setCustomer({ ...customer, phone: e.target.value })
                  }
                  placeholder="082 000 0000"
                />
              </label>
              <label>
                Email (optional)
                <input
                  value={customer.email}
                  onChange={e =>
                    setCustomer({ ...customer, email: e.target.value })
                  }
                  placeholder="name@email.com"
                />
              </label>
              <label>
                Vehicle (optional)
                <input
                  value={customer.vehicle}
                  onChange={e =>
                    setCustomer({ ...customer, vehicle: e.target.value })
                  }
                  placeholder="Vehicle model"
                />
              </label>
              <label>
                Registration (optional)
                <input
                  value={customer.plate}
                  onChange={e =>
                    setCustomer({ ...customer, plate: e.target.value })
                  }
                  placeholder="ABC 123 GP"
                />
              </label>
            </div>
            <div className="modal-actions">
              <button
                className="secondary"
                onClick={() => setShowCustomer(false)}
              >
                Cancel
              </button>
              <button className="primary" onClick={addCustomer}>
                Save customer <Check size={16} />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
function Metric({
  icon: Icon,
  label,
  value,
  trend,
  positive,
}: {
  icon: any;
  label: string;
  value: string;
  trend?: string;
  positive?: boolean;
}) {
  return (
    <div className="metric">
      <div className="metric-top">
        <span>{label}</span>
        <i>
          <Icon size={17} />
        </i>
      </div>
      <strong>{value}</strong>
      <small>
        {positive && <ArrowUpRight size={13} />}{' '}
        {trend || 'Recorded in this session'}
      </small>
    </div>
  );
}
export default App;
