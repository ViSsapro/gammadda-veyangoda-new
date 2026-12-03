import { useEffect, useRef, useState } from "react";
import {
  Utensils,
  ShoppingBag,
  Search,
  CalendarCheck,
  MapPin,
  Phone,
  Clock,
  Leaf,
  Flame,
  Bike,
  Users,
  Bell,
  RefreshCw,
  PlusCircle,
  Trash2,
  Lock,
} from "lucide-react";
import { RESTAURANT_INFO, DEFAULT_MENU } from "./data/restaurantData";

// Link එකේ අගට දාන රහස් වචනය (#gammaddavvvipstafff)
const SECRET_STAFF_HASH = "#gammaddavvvipstafff";

const STORAGE_KEYS = {
  menu: "gammadda_react_menu_v1",
  orders: "gammadda_react_orders_v1",
  bookings: "gammadda_react_bookings_v1",
};

const STATUS_LABELS_SI = {
  Pending: "භාරගෙන ඇත (Pending)",
  Processing: "දැන් හද හදා ඉන්නේ (Processing)",
  "Out for Delivery": "ඩිලිවරි එකට භාර දුන්නා (Out for Delivery)",
  Completed: "ඕඩරය සම්පූර්ණයි (Completed)",
};

const BOOKING_STATUS_LABELS = {
  Pending: "Pending (සලකා බලමින් පවතී)",
  Approved: "Approved (අනුමත කළා)",
  Declined: "Declined (ප්‍රතික්ෂේප කළා)",
};

const STATUS_FLOW = ["Pending", "Processing", "Out for Delivery", "Completed"];

function readJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors
  }
}

function playNotificationBeep() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(880, ctx.currentTime);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.35);
  } catch {
    // Ignore autoplay blocks
  }
}

export default function App() {
  const [view, setView] = useState(() =>
    window.location.hash === SECRET_STAFF_HASH ? "staff" : "customer"
  );
  const [menu, setMenu] = useState(() => readJson(STORAGE_KEYS.menu, DEFAULT_MENU));
  const [orders, setOrders] = useState(() => readJson(STORAGE_KEYS.orders, []));
  const [bookings, setBookings] = useState(() => readJson(STORAGE_KEYS.bookings, []));

  // Menu filter & Order modal
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [orderModalItem, setOrderModalItem] = useState(null);
  const [orderForm, setOrderForm] = useState({
    customer_name: "",
    phone: "",
    address: "",
    qty: 1,
    note: "",
  });
  const [orderConfirmation, setOrderConfirmation] = useState(null);

  // Order & Booking trackers
  const [trackQuery, setTrackQuery] = useState("");
  const [trackedOrders, setTrackedOrders] = useState([]);
  const [trackError, setTrackError] = useState("");

  const [bookingForm, setBookingForm] = useState({
    customer_name: "",
    phone: "",
    date: "",
    guests: "",
    note: "",
  });
  const [bookingConfirmation, setBookingConfirmation] = useState(null);
  const [bookingTrackQuery, setBookingTrackQuery] = useState("");
  const [trackedBookings, setTrackedBookings] = useState([]);
  const [bookingTrackError, setBookingTrackError] = useState("");

  // Staff auth & dashboard
  const [isStaffLoggedIn, setIsStaffLoggedIn] = useState(false);
  const [staffLoginForm, setStaffLoginForm] = useState({ username: "", password: "" });
  const [staffLoginError, setStaffLoginError] = useState("");
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [staffTab, setStaffTab] = useState("orders");

  // New menu item form
  const [newItem, setNewItem] = useState({
    name: "",
    price: "",
    category: "main",
    image: "",
    description: "",
  });
  const [addItemMsg, setAddItemMsg] = useState("");

  // Live toasts
  const [toasts, setToasts] = useState([]);
  const seenOrderIdsRef = useRef(null);
  const seenBookingIdsRef = useRef(null);

  // URL hash (#රහස්_වචනය) වෙනස් වෙද්දී Staff / Customer view මාරු කිරීම
  useEffect(() => {
    const handleHashChange = () => {
      if (window.location.hash === SECRET_STAFF_HASH) {
        if ("Notification" in window && Notification.permission === "default") {
          Notification.requestPermission().catch(() => {});
        }
        seenOrderIdsRef.current = new Set(orders.map((o) => o.order_id));
        seenBookingIdsRef.current = new Set(bookings.map((b) => b.booking_id));
        setView("staff");
        window.scrollTo({ top: 0, behavior: "smooth" });
      } else {
        setView("customer");
      }
    };

    window.addEventListener("hashchange", handleHashChange);
    return () => window.removeEventListener("hashchange", handleHashChange);
  }, [orders, bookings]);

// Scroll-reveal animation observer (works on load & repeats on scroll)
useEffect(() => {
  if (view !== "customer") return;

  const targets = document.querySelectorAll(
    "section .section-title, .about-grid, .menu-card, .tracker-box, .booking-container"
  );
  if (!targets.length) return;

  const checkVisible = () => {
    const vh = window.innerHeight || document.documentElement.clientHeight;
    targets.forEach((el) => {
      const rect = el.getBoundingClientRect();
      const inView = rect.top < vh * 0.92 && rect.bottom > vh * 0.08;
      if (inView) {
        el.classList.add("is-visible");
      } else {
        el.classList.remove("is-visible");
      }
    });
  };

  targets.forEach((el) => el.classList.add("reveal-item"));
  checkVisible();

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
        } else {
          entry.target.classList.remove("is-visible");
        }
      });
    },
    { threshold: 0, rootMargin: "0px" }
  );

  targets.forEach((el) => observer.observe(el));
  window.addEventListener("scroll", checkVisible, { passive: true });
  window.addEventListener("resize", checkVisible, { passive: true });

  return () => {
    observer.disconnect();
    window.removeEventListener("scroll", checkVisible);
    window.removeEventListener("resize", checkVisible);
  };
}, [view, categoryFilter, menu.length]);
  // Persist menu, orders, bookings to localStorage
  useEffect(() => {
    writeJson(STORAGE_KEYS.menu, menu);
  }, [menu]);

  useEffect(() => {
    writeJson(STORAGE_KEYS.orders, orders);
  }, [orders]);

  useEffect(() => {
    writeJson(STORAGE_KEYS.bookings, bookings);
  }, [bookings]);

  const pushToast = (title, message) => {
    playNotificationBeep();
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [{ id, title, message }, ...prev].slice(0, 5));
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 8000);

    if ("Notification" in window && Notification.permission === "granted") {
      try {
        new Notification(title, { body: message });
      } catch {
        // Ignore
      }
    }
  };

  // Sync across tabs/windows + detect incoming orders/bookings in real time
  useEffect(() => {
    if (seenOrderIdsRef.current === null) {
      seenOrderIdsRef.current = new Set(orders.map((o) => o.order_id));
    }
    if (seenBookingIdsRef.current === null) {
      seenBookingIdsRef.current = new Set(bookings.map((b) => b.booking_id));
    }

    const syncFromStorage = () => {
      const latestOrders = readJson(STORAGE_KEYS.orders, []);
      const latestBookings = readJson(STORAGE_KEYS.bookings, []);
      const latestMenu = readJson(STORAGE_KEYS.menu, DEFAULT_MENU);

      setOrders(latestOrders);
      setBookings(latestBookings);
      setMenu(latestMenu);

      if (isStaffLoggedIn) {
        latestOrders.forEach((o) => {
          if (!seenOrderIdsRef.current.has(o.order_id)) {
            seenOrderIdsRef.current.add(o.order_id);
            pushToast(
              "නව ඕඩරයක් ආවා! (New Order)",
              `#${o.order_id} • ${o.item_name} (x${o.qty}) — ${o.customer_name}`
            );
          }
        });

        latestBookings.forEach((b) => {
          if (!seenBookingIdsRef.current.has(b.booking_id)) {
            seenBookingIdsRef.current.add(b.booking_id);
            pushToast(
              "නව Table Booking එකක් ආවා!",
              `#${b.booking_id} • ${b.date} (${b.guests}) — ${b.customer_name}`
            );
          }
        });
      } else {
        seenOrderIdsRef.current = new Set(latestOrders.map((o) => o.order_id));
        seenBookingIdsRef.current = new Set(latestBookings.map((b) => b.booking_id));
      }
    };

    window.addEventListener("storage", syncFromStorage);
    const interval = setInterval(syncFromStorage, 2000);
    return () => {
      window.removeEventListener("storage", syncFromStorage);
      clearInterval(interval);
    };
  }, [isStaffLoggedIn, orders, bookings]);

  const exitStaffViewToCustomer = () => {
    if (window.location.hash === SECRET_STAFF_HASH) {
      window.history.replaceState(
        null,
        "",
        window.location.pathname + window.location.search
      );
    }
    setView("customer");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // Customer Order Submit
  const handleOrderSubmit = (e) => {
    e.preventDefault();
    if (!orderModalItem) return;

    const orderId = `GM${Math.floor(10000 + Math.random() * 90000)}`;
    const newOrder = {
      order_id: orderId,
      customer_name: orderForm.customer_name.trim(),
      phone: orderForm.phone.trim(),
      address: orderForm.address.trim(),
      item_name: orderModalItem.name,
      item_price: orderModalItem.price,
      qty: Math.max(1, Number(orderForm.qty) || 1),
      note: orderForm.note.trim() || "නැත",
      status: "Pending",
      created_at: new Date().toLocaleString("si-LK"),
    };

    const updated = [newOrder, ...orders];
    setOrders(updated);
    writeJson(STORAGE_KEYS.orders, updated);

    setOrderConfirmation(newOrder);
    setTrackQuery(orderId);
    setOrderForm({ customer_name: "", phone: "", address: "", qty: 1, note: "" });
  };

  // Customer Order Track
  const handleTrackOrder = (e) => {
    e.preventDefault();
    const q = trackQuery.trim().toLowerCase();
    const cleanPhone = q.replace(/\s+/g, "");
    const matches = orders.filter(
      (o) =>
        o.order_id.toLowerCase() === q ||
        o.phone.toLowerCase().replace(/\s+/g, "") === cleanPhone
    );

    if (!matches.length) {
      setTrackedOrders([]);
      setTrackError("එම Order ID / දුරකථන අංකයට අදාළ ඕඩරයක් හමු නොවීය.");
    } else {
      setTrackError("");
      setTrackedOrders(matches.slice(0, 5));
    }
  };

  // Customer Table Booking Submit
  const handleBookingSubmit = (e) => {
    e.preventDefault();
    const bookingId = `BK${Math.floor(10000 + Math.random() * 90000)}`;
    const newBooking = {
      booking_id: bookingId,
      customer_name: bookingForm.customer_name.trim(),
      phone: bookingForm.phone.trim(),
      date: bookingForm.date,
      guests: bookingForm.guests,
      note: bookingForm.note.trim() || "නැත",
      status: "Pending",
      created_at: new Date().toLocaleString("si-LK"),
    };

    const updated = [newBooking, ...bookings];
    setBookings(updated);
    writeJson(STORAGE_KEYS.bookings, updated);

    setBookingConfirmation(newBooking);
    setBookingTrackQuery(bookingId);
    setBookingForm({ customer_name: "", phone: "", date: "", guests: "", note: "" });
  };

  // Customer Booking Track
  const handleTrackBooking = (e) => {
    e.preventDefault();
    const q = bookingTrackQuery.trim().toLowerCase();
    const cleanPhone = q.replace(/\s+/g, "");
    const matches = bookings.filter(
      (b) =>
        b.booking_id.toLowerCase() === q ||
        b.phone.toLowerCase().replace(/\s+/g, "") === cleanPhone
    );

    if (!matches.length) {
      setTrackedBookings([]);
      setBookingTrackError("එම Booking ID / දුරකථන අංකයට අදාළ වෙන්කරවා ගැනීමක් හමු නොවීය.");
    } else {
      setBookingTrackError("");
      setTrackedBookings(matches.slice(0, 5));
    }
  };

  // Staff Login via Vercel Serverless Function (/api/staff-login)
  const handleStaffLogin = async (e) => {
    e.preventDefault();
    setIsLoggingIn(true);
    setStaffLoginError("");

    try {
      const res = await fetch("/api/staff-login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: staffLoginForm.username.trim(),
          password: staffLoginForm.password,
        }),
      });

      const data = await res.json();

      if (res.ok && data.ok) {
        setStaffLoginError("");
        setIsStaffLoggedIn(true);
        seenOrderIdsRef.current = new Set(orders.map((o) => o.order_id));
        seenBookingIdsRef.current = new Set(bookings.map((b) => b.booking_id));
        setStaffLoginForm({ username: "", password: "" });
      } else {
        setStaffLoginError(data.error || "වැරදි Username හෝ Password ඇතුළත් කර ඇත.");
      }
    } catch {
      setStaffLoginError("Server එක සම්බන්ධ කරගැනීමට නොහැකි විය.");
    } finally {
      setIsLoggingIn(false);
    }
  };

  // Update Order Status (Completed is locked)
  const updateOrderStatus = (orderId, newStatus) => {
    setOrders((prev) =>
      prev.map((o) =>
        o.order_id === orderId && o.status !== "Completed"
          ? { ...o, status: newStatus }
          : o
      )
    );
  };

  // Approve / Decline Booking
  const updateBookingStatus = (bookingId, newStatus) => {
    setBookings((prev) =>
      prev.map((b) => (b.booking_id === bookingId ? { ...b, status: newStatus } : b))
    );
  };

  // Add Menu Item
  const handleAddMenuItem = (e) => {
    e.preventDefault();
    let formattedPrice = newItem.price.trim();
    if (!formattedPrice.toLowerCase().startsWith("rs")) {
      formattedPrice = `Rs. ${formattedPrice}`;
    }

    const nextId =
      menu.reduce((max, item) => Math.max(max, Number(item.id) || 0), 0) + 1;

    const created = {
      id: nextId,
      name: newItem.name.trim(),
      price: formattedPrice,
      category: newItem.category,
      image: newItem.image.trim(),
      description: newItem.description.trim(),
    };

    setMenu((prev) => [...prev, created]);
    setNewItem({ name: "", price: "", category: "main", image: "", description: "" });
    setAddItemMsg(`"${created.name}" Menu එකට Add වුණා!`);
  };

  const handleRemoveMenuItem = (id) => {
    setMenu((prev) => prev.filter((item) => item.id !== id));
  };

  const pendingBookingsCount = bookings.filter((b) => b.status === "Pending").length;
  const filteredMenu =
    categoryFilter === "all"
      ? menu
      : menu.filter((item) => item.category === categoryFilter);

  return (
    <div>
      {/* Live Toast Notifications */}
      {toasts.length > 0 && (
        <div className="live-toast-container">
          {toasts.map((t) => (
            <div key={t.id} className="live-toast">
              <div className="live-toast-title">
                <span>
                  <Bell size={15} /> {t.title}
                </span>
                <button
                  type="button"
                  style={{
                    background: "none",
                    border: "none",
                    color: "#a8a29e",
                    cursor: "pointer",
                    fontSize: "1.1rem",
                  }}
                  onClick={() => setToasts((prev) => prev.filter((item) => item.id !== t.id))}
                >
                  &times;
                </button>
              </div>
              <div>{t.message}</div>
            </div>
          ))}
        </div>
      )}

      {/* Navbar */}
      <header>
        <button
          type="button"
          className="logo"
          onClick={exitStaffViewToCustomer}
        >
          <Utensils size={24} /> {RESTAURANT_INFO.name}{" "}
          <span>{RESTAURANT_INFO.englishName}</span>
        </button>

        {view === "customer" ? (
          <>
            <nav>
              <ul>
                <li>
                  <a href="#home">මුල් පිටුව</a>
                </li>
                <li>
                  <a href="#about">අප ගැන</a>
                </li>
                <li>
                  <a href="#menu">ආහාර වට්ටෝරුව</a>
                </li>
                <li>
                  <a href="#track">ඕඩර් තත්ත්වය</a>
                </li>
                <li>
                  <a href="#booking">වෙන්කරවා ගැනීම්</a>
                </li>
              </ul>
            </nav>
            <div className="header-actions">
              <a href="#booking" className="btn-reserve">
                Book a Table
              </a>
            </div>
          </>
        ) : (
          <div className="header-actions">
            <button
              type="button"
              className="btn-outline"
              onClick={exitStaffViewToCustomer}
            >
              View Website
            </button>
            {isStaffLoggedIn && (
              <button
                type="button"
                className="btn-logout"
                onClick={() => setIsStaffLoggedIn(false)}
              >
                Logout
              </button>
            )}
          </div>
        )}
      </header>

      {view === "customer" ? (
        <>
          {/* Hero */}
          <section id="home" className="hero">
            <h1>
              {RESTAURANT_INFO.name} ({RESTAURANT_INFO.englishName})
            </h1>
            <h2>අපේකම පිරුණු නියම ගැමි රසය</h2>
            <p>
              නැවුම් කුළුබඩු සහ දේශීය අමුද්‍රව්‍ය යොදාගෙන, ආදරයෙන් පිළියෙළ කරන
              සාම්ප්‍රදායික සහ නවීන ආහාර වේලක රස විඳින්න අදම පැමිණෙන්න.
            </p>
            <div className="hero-btns">
              <a href="#menu" className="btn-reserve">
                ආහාර වට්ටෝරුව බලන්න
              </a>
              <a href="#track" className="btn-outline">
                මගේ ඕඩරය බලන්න
              </a>
            </div>
          </section>

          {/* About */}
          <section id="about">
            <div className="section-title">
              <h2>ගම්මැද්ද අපේ කතාව</h2>
              <p>සාම්ප්‍රදායික ශ්‍රී ලාංකික ආගන්තුක සත්කාරය</p>
            </div>
            <div className="about-grid">
              <div className="about-img">
                <img
                  src="https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=900&q=80"
                  alt="Gammadda Restaurant"
                />
              </div>
              <div className="about-content">
                <h3>ගමේ සුවඳත් එක්ක රසවත් ආහාර වේලක්</h3>
                <p>
                  "ගම්මැද්ද" අවන්හල ආරම්භ කළේ කාර්යබහුල ජීවිතයෙන් මිදී, නිස්කලංක
                  පරිසරයක සිට පිරිසිදු, ගුණාත්මක සහ නියම ගැමි රසයෙන් යුත් ආහාර
                  වේලක් ඔබට ලබා දීමේ අරමුණින්.
                </p>
                <div className="features">
                  <div className="feature-item">
                    <Leaf size={20} />
                    <span>100% නැවුම් අමුද්‍රව්‍ය</span>
                  </div>
                  <div className="feature-item">
                    <Flame size={20} />
                    <span>සාම්ප්‍රදායික ඉවුම් පිහුම්</span>
                  </div>
                  <div className="feature-item">
                    <Bike size={20} />
                    <span>ඉක්මන් Delivery සේවාව</span>
                  </div>
                  <div className="feature-item">
                    <Users size={20} />
                    <span>පවුලේ සැමට නිදහස් පරිසරය</span>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Menu */}
          <section id="menu">
            <div className="section-title">
              <h2>අපේ විශේෂ ආහාර වට්ටෝරුව</h2>
              <p>ඔබ කැමතිම ආහාර වේල තෝරාගෙන කෙලින්ම ඇණවුම් කරන්න</p>
            </div>

            <div className="menu-filters">
              {[
                { key: "all", label: "සියල්ල (All)" },
                { key: "main", label: "ප්‍රධාන ආහාර (Main Dishes)" },
                { key: "kottu", label: "කොත්තු & රයිස්" },
                { key: "drinks", label: "බීම වර්ග (Beverages)" },
              ].map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  className={`filter-btn ${categoryFilter === tab.key ? "active" : ""}`}
                  onClick={() => setCategoryFilter(tab.key)}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="menu-grid">
              {filteredMenu.map((item) => (
                <div key={item.id} className="menu-card">
                  <img src={item.image} alt={item.name} />
                  <div className="menu-info">
                    <div className="menu-header">
                      <h4>{item.name}</h4>
                      <span className="price">{item.price}</span>
                    </div>
                    <p>{item.description}</p>
                    <button
                      type="button"
                      className="order-btn"
                      onClick={() => {
                        setOrderConfirmation(null);
                        setOrderModalItem(item);
                      }}
                    >
                      <ShoppingBag size={17} /> Order Now
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Order Status Tracker */}
          <section id="track">
            <div className="section-title">
              <h2>ඔබගේ ඕඩරයේ තත්ත්වය බලන්න (Track Order)</h2>
              <p>Order ID එක (GMxxxxx) හෝ දුරකථන අංකය ඇතුළත් කරන්න</p>
            </div>

            <div className="tracker-box">
              <form className="tracker-form" onSubmit={handleTrackOrder}>
                <input
                  type="text"
                  placeholder="Order ID (GMxxxxx) හෝ Phone Number..."
                  value={trackQuery}
                  onChange={(e) => setTrackQuery(e.target.value)}
                  required
                />
                <button type="submit" className="submit-btn">
                  <Search size={17} /> Track Status
                </button>
              </form>

              {trackError && <p className="error-msg">{trackError}</p>}

              <div className="track-result">
                {trackedOrders.map((order) => {
                  const isCompleted = order.status === "Completed";
                  const stepIdxMap = {
                    Pending: 0,
                    Processing: 1,
                    "Out for Delivery": 2,
                    Completed: 3,
                  };
                  const activeStep = stepIdxMap[order.status] ?? 0;
                  const badgeClass =
                    order.status === "Out for Delivery"
                      ? "status-Out"
                      : `status-${order.status}`;

                  return (
                    <div
                      key={order.order_id}
                      className={`tracked-order-card ${
                        isCompleted ? "completed-card" : ""
                      }`}
                    >
                      <div className="tracked-top">
                        <div>
                          <strong>Order ID: {order.order_id}</strong> —{" "}
                          {order.item_name} (x{order.qty})
                          <div className="muted-text" style={{ fontSize: "0.85rem" }}>
                            {order.customer_name} | {order.created_at}
                          </div>
                        </div>
                        <span className={`status-badge ${badgeClass}`}>
                          {isCompleted && <span className="green-check-icon">✓</span>}
                          {STATUS_LABELS_SI[order.status] || order.status}
                        </span>
                      </div>
                      <div className="progress-steps">
                        {STATUS_FLOW.map((st, idx) => {
                          const done = idx <= activeStep;
                          const finalDone = isCompleted && idx === 3;
                          return (
                            <div
                              key={st}
                              className={`step-pill ${
                                finalDone ? "done completed-step" : done ? "done" : ""
                              }`}
                            >
                              {finalDone && <span className="green-check-icon">✓ </span>}
                              {STATUS_LABELS_SI[st]}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>

          {/* Table Booking & Contact */}
          <section id="booking">
            <div className="section-title">
              <h2>මේසයක් වෙන්කරවා ගන්න & අපව අමතන්න</h2>
              <p>විශේෂ උත්සව සහ පවුලේ හමුවීම් සඳහා කලින් වෙන්කරවා ගන්න</p>
            </div>

            <div className="booking-container">
              <div className="contact-details">
                <h3>අපගේ තොරතුරු</h3>
                <div className="info-item">
                  <MapPin size={22} />
                  <div>
                    <strong>ලිපිනය:</strong>
                    <p className="muted-text">{RESTAURANT_INFO.address}</p>
                  </div>
                </div>
                <div className="info-item">
                  <Phone size={22} />
                  <div>
                    <strong>දුරකථන අංකය:</strong>
                    <p className="muted-text">{RESTAURANT_INFO.phone}</p>
                  </div>
                </div>
                <div className="info-item">
                  <Clock size={22} />
                  <div>
                    <strong>විවෘතව තබන වේලාවන්:</strong>
                    <p className="muted-text">{RESTAURANT_INFO.hours}</p>
                  </div>
                </div>
              </div>

              <div className="booking-form">
                <form onSubmit={handleBookingSubmit}>
                  <input
                    type="text"
                    placeholder="ඔබේ නම (Your Name)"
                    value={bookingForm.customer_name}
                    onChange={(e) =>
                      setBookingForm({ ...bookingForm, customer_name: e.target.value })
                    }
                    required
                  />
                  <input
                    type="tel"
                    placeholder="දුරකථන අංකය (Phone Number)"
                    value={bookingForm.phone}
                    onChange={(e) =>
                      setBookingForm({ ...bookingForm, phone: e.target.value })
                    }
                    required
                  />
                  <input
                    type="date"
                    value={bookingForm.date}
                    onChange={(e) =>
                      setBookingForm({ ...bookingForm, date: e.target.value })
                    }
                    required
                  />
                  <select
                    value={bookingForm.guests}
                    onChange={(e) =>
                      setBookingForm({ ...bookingForm, guests: e.target.value })
                    }
                    required
                  >
                    <option value="">පැමිණෙන පිරිස (Number of Guests)</option>
                    <option value="2 දෙනෙක් (2 Persons)">2 දෙනෙක් (2 Persons)</option>
                    <option value="4 දෙනෙක් (4 Persons)">4 දෙනෙක් (4 Persons)</option>
                    <option value="6 දෙනෙක් (6 Persons)">6 දෙනෙක් (6 Persons)</option>
                    <option value="පවුලේ පිරිසක් (Family Group)">
                      පවුලේ පිරිසක් (Family Group)
                    </option>
                  </select>
                  <textarea
                    rows="3"
                    placeholder="විශේෂ ඉල්ලීම් ඇත්නම් සඳහන් කරන්න..."
                    value={bookingForm.note}
                    onChange={(e) =>
                      setBookingForm({ ...bookingForm, note: e.target.value })
                    }
                  />
                  <button type="submit" className="submit-btn">
                    <CalendarCheck size={18} /> වෙන්කරවා ගැනීම තහවුරු කරන්න
                  </button>
                </form>

                {bookingConfirmation && (
                  <div className="order-confirm">
                    <strong>වෙන්කරවා ගැනීමේ ඉල්ලීම Staff Panel වෙත යවන ලදී!</strong>
                    <br />
                    Booking ID: <strong>{bookingConfirmation.booking_id}</strong>
                  </div>
                )}

                <div className="booking-track-box">
                  <p className="muted-text" style={{ fontSize: "0.88rem", marginBottom: 8 }}>
                    Booking තත්ත්වය බලන්න (Booking ID / Phone):
                  </p>
                  <form className="tracker-form" onSubmit={handleTrackBooking}>
                    <input
                      type="text"
                      placeholder="BKxxxxx හෝ Phone Number..."
                      value={bookingTrackQuery}
                      onChange={(e) => setBookingTrackQuery(e.target.value)}
                      required
                    />
                    <button type="submit" className="btn-small">
                      Check Booking
                    </button>
                  </form>
                  {bookingTrackError && <p className="error-msg">{bookingTrackError}</p>}
                  <div className="track-result">
                    {trackedBookings.map((b) => (
                      <div
                        key={b.booking_id}
                        className="tracked-order-card"
                        style={{ padding: 14 }}
                      >
                        <div className="tracked-top" style={{ marginBottom: 4 }}>
                          <div>
                            <strong>{b.booking_id}</strong> — {b.date} ({b.guests})
                            <div className="muted-text" style={{ fontSize: "0.82rem" }}>
                              {b.customer_name} ({b.phone})
                            </div>
                          </div>
                          <span className={`status-badge status-${b.status}`}>
                            {BOOKING_STATUS_LABELS[b.status] || b.status}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </section>

          <footer>
            <p>
              &copy; 2026 {RESTAURANT_INFO.name} ({RESTAURANT_INFO.englishName})
              Restaurant. සියලුම හිමිකම් ඇවිරිණි.
            </p>
          </footer>
        </>
      ) : (
        /* Staff / Admin View */
        <main className="staff-main">
          {!isStaffLoggedIn ? (
            <div className="staff-panel-card staff-login-card">
              <h2>
                <Lock size={20} /> Staff Login
              </h2>
              <p className="muted-text" style={{ margin: "8px 0 18px" }}>
                ස්ටාෆ් සාමාජිකයින්ට පමණක් පිවිසිය හැක
              </p>
              <form className="modal-form" onSubmit={handleStaffLogin}>
                <input
                  type="text"
                  placeholder="Username"
                  value={staffLoginForm.username}
                  onChange={(e) =>
                    setStaffLoginForm({ ...staffLoginForm, username: e.target.value })
                  }
                  required
                />
                <input
                  type="password"
                  placeholder="Password"
                  value={staffLoginForm.password}
                  onChange={(e) =>
                    setStaffLoginForm({ ...staffLoginForm, password: e.target.value })
                  }
                  required
                />
                <button type="submit" className="submit-btn" disabled={isLoggingIn}>
                  {isLoggingIn ? "Logging in..." : "Login"}
                </button>
              </form>
              {staffLoginError && <p className="error-msg">{staffLoginError}</p>}
            </div>
          ) : (
            <div className="staff-panel-card">
              {pendingBookingsCount > 0 && (
                <div className="booking-notif-banner">
                  <span>
                    <Bell size={17} />{" "}
                    <strong>
                      නව වෙන්කරවා ගැනීමේ ඉල්ලීම් {pendingBookingsCount}ක්
                    </strong>{" "}
                    ඇවිත් තියෙනවා! Approve කරනවද නැද්ද කියලා තීරණය කරන්න.
                  </span>
                  <button
                    type="button"
                    className="btn-small"
                    onClick={() => setStaffTab("bookings")}
                  >
                    බලන්න
                  </button>
                </div>
              )}

              <div className="staff-tabs">
                <button
                  type="button"
                  className={`staff-tab ${staffTab === "orders" ? "active" : ""}`}
                  onClick={() => setStaffTab("orders")}
                >
                  Orders & Status ({orders.length})
                </button>
                <button
                  type="button"
                  className={`staff-tab ${staffTab === "bookings" ? "active" : ""}`}
                  onClick={() => setStaffTab("bookings")}
                >
                  Table Bookings
                  {pendingBookingsCount > 0 && (
                    <span className="notif-badge">{pendingBookingsCount}</span>
                  )}
                </button>
                <button
                  type="button"
                  className={`staff-tab ${staffTab === "menu" ? "active" : ""}`}
                  onClick={() => setStaffTab("menu")}
                >
                  Add & Remove Menu Items
                </button>
              </div>

              {staffTab === "orders" && (
                <div>
                  <div className="staff-actions-row">
                    <h3>පාරිභෝගික ඕඩර්ස් (Live Status Control)</h3>
                    <button
                      type="button"
                      className="btn-small"
                      onClick={() => setOrders(readJson(STORAGE_KEYS.orders, []))}
                    >
                      <RefreshCw size={15} /> Refresh
                    </button>
                  </div>
                  <div className="staff-orders-list">
                    {!orders.length ? (
                      <p className="muted-text">තවම ඕඩර්ස් ඇවිත් නැහැ.</p>
                    ) : (
                      orders.map((o) => {
                        const isCompleted = o.status === "Completed";
                        return (
                          <div
                            key={o.order_id}
                            className={`staff-order-card ${
                              isCompleted ? "completed-order" : ""
                            }`}
                          >
                            <div className="staff-order-meta">
                              <strong>#{o.order_id}</strong> — {o.item_name} (x{o.qty}) •{" "}
                              <span className="price">{o.item_price}</span>
                              <p>
                                Customer: <strong>{o.customer_name}</strong> ({o.phone}) |
                                Address: {o.address}
                              </p>
                              <p>
                                Note: {o.note} | Time: {o.created_at}
                              </p>
                            </div>
                            <div className="staff-order-controls">
                              {isCompleted ? (
                                <>
                                  <span className="completed-badge-locked">
                                    <span className="green-check-icon">✓</span> Completed
                                  </span>
                                  <select className="locked-select" disabled value="Completed">
                                    <option value="Completed">Completed (කම්ප්ලීට් කළා)</option>
                                  </select>
                                </>
                              ) : (
                                <select
                                  value={o.status}
                                  onChange={(e) =>
                                    updateOrderStatus(o.order_id, e.target.value)
                                  }
                                >
                                  <option value="Pending">Pending (භාරගත්තා)</option>
                                  <option value="Processing">Processing (හද හදා ඉන්නේ)</option>
                                  <option value="Out for Delivery">
                                    Out for Delivery (ඩිලිවරි එකට දුන්නා)
                                  </option>
                                  <option value="Completed">Completed (කම්ප්ලීට් කළා)</option>
                                </select>
                              )}
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              )}

              {staffTab === "bookings" && (
                <div>
                  <div className="staff-actions-row">
                    <h3>මේස වෙන්කරවා ගැනීම් (Approve / Decline)</h3>
                    <button
                      type="button"
                      className="btn-small"
                      onClick={() => setBookings(readJson(STORAGE_KEYS.bookings, []))}
                    >
                      <RefreshCw size={15} /> Refresh
                    </button>
                  </div>
                  <div className="staff-orders-list">
                    {!bookings.length ? (
                      <p className="muted-text">තවම වෙන්කරවා ගැනීම් ඇවිත් නැහැ.</p>
                    ) : (
                      bookings.map((b) => (
                        <div key={b.booking_id} className="staff-order-card">
                          <div className="staff-order-meta">
                            <strong>#{b.booking_id}</strong> — {b.date} •{" "}
                            <span className="price">{b.guests}</span>
                            <p>
                              Customer: <strong>{b.customer_name}</strong> ({b.phone})
                            </p>
                            <p>
                              Note: {b.note} | Time: {b.created_at}
                            </p>
                          </div>
                          <div className="staff-order-controls">
                            {b.status === "Pending" ? (
                              <>
                                <button
                                  type="button"
                                  className="btn-approve"
                                  onClick={() =>
                                    updateBookingStatus(b.booking_id, "Approved")
                                  }
                                >
                                  ✓ Approve
                                </button>
                                <button
                                  type="button"
                                  className="btn-decline"
                                  onClick={() =>
                                    updateBookingStatus(b.booking_id, "Declined")
                                  }
                                >
                                  ✕ Declined
                                </button>
                              </>
                            ) : (
                              <span className={`status-badge status-${b.status}`}>
                                {BOOKING_STATUS_LABELS[b.status] || b.status}
                              </span>
                            )}
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}

              {staffTab === "menu" && (
                <div className="staff-menu-split">
                  <div className="staff-subbox">
                    <h3>
                      <PlusCircle size={18} /> අලුත් Item එකක් Add කරන්න
                    </h3>
                    <form className="modal-form" onSubmit={handleAddMenuItem}>
                      <input
                        type="text"
                        placeholder="අයිටම් එකේ නම"
                        value={newItem.name}
                        onChange={(e) =>
                          setNewItem({ ...newItem, name: e.target.value })
                        }
                        required
                      />
                      <input
                        type="text"
                        placeholder="මිල (උදා: Rs. 1,250 හෝ 1250)"
                        value={newItem.price}
                        onChange={(e) =>
                          setNewItem({ ...newItem, price: e.target.value })
                        }
                        required
                      />
                      <select
                        value={newItem.category}
                        onChange={(e) =>
                          setNewItem({ ...newItem, category: e.target.value })
                        }
                      >
                        <option value="main">ප්‍රධාන ආහාර (Main Dishes)</option>
                        <option value="kottu">කොත්තු & රයිස්</option>
                        <option value="drinks">බීම වර්ග (Beverages)</option>
                      </select>
                      <input
                        type="url"
                        placeholder="Photo Link (https://...)"
                        value={newItem.image}
                        onChange={(e) =>
                          setNewItem({ ...newItem, image: e.target.value })
                        }
                        required
                      />
                      <textarea
                        rows="3"
                        placeholder="අයිටම් එකේ විස්තරය..."
                        value={newItem.description}
                        onChange={(e) =>
                          setNewItem({ ...newItem, description: e.target.value })
                        }
                        required
                      />
                      <button type="submit" className="submit-btn">
                        + Add Item
                      </button>
                    </form>
                    {addItemMsg && <p className="success-msg">{addItemMsg}</p>}
                  </div>

                  <div className="staff-subbox">
                    <h3>දැනට තියෙන Items</h3>
                    <div className="staff-menu-list">
                      {menu.map((item) => (
                        <div key={item.id} className="staff-menu-row">
                          <div className="staff-menu-left">
                            <img
                              src={item.image}
                              alt={item.name}
                              className="staff-menu-thumb"
                            />
                            <div>
                              <strong>{item.name}</strong>
                              <div className="price" style={{ fontSize: "0.92rem" }}>
                                {item.price}
                              </div>
                            </div>
                          </div>
                          <button
                            type="button"
                            className="btn-remove-item"
                            onClick={() => handleRemoveMenuItem(item.id)}
                          >
                            <Trash2 size={15} /> Remove
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </main>
      )}

      {/* Order Modal */}
      {orderModalItem && (
        <div
          className="modal-overlay"
          onClick={(e) => {
            if (e.target.classList.contains("modal-overlay")) setOrderModalItem(null);
          }}
        >
          <div className="modal-box">
            <button
              type="button"
              className="modal-close"
              onClick={() => setOrderModalItem(null)}
            >
              &times;
            </button>
            <h3>
              <ShoppingBag size={20} /> ඕඩරය සම්පූර්ණ කරන්න
            </h3>
            <p className="modal-subtitle">
              {orderModalItem.name} — {orderModalItem.price}
            </p>
            <form className="modal-form" onSubmit={handleOrderSubmit}>
              <input
                type="text"
                placeholder="ඔබේ නම (Your Name)"
                value={orderForm.customer_name}
                onChange={(e) =>
                  setOrderForm({ ...orderForm, customer_name: e.target.value })
                }
                required
              />
              <input
                type="tel"
                placeholder="දුරකථන අංකය (Phone Number)"
                value={orderForm.phone}
                onChange={(e) =>
                  setOrderForm({ ...orderForm, phone: e.target.value })
                }
                required
              />
              <input
                type="text"
                placeholder="Delivery ලිපිනය (Delivery Address)"
                value={orderForm.address}
                onChange={(e) =>
                  setOrderForm({ ...orderForm, address: e.target.value })
                }
                required
              />
              <input
                type="number"
                min="1"
                value={orderForm.qty}
                onChange={(e) =>
                  setOrderForm({ ...orderForm, qty: e.target.value })
                }
                required
              />
              <textarea
                rows="2"
                placeholder="විශේෂ සටහන්..."
                value={orderForm.note}
                onChange={(e) =>
                  setOrderForm({ ...orderForm, note: e.target.value })
                }
              />
              <button type="submit" className="submit-btn">
                ඕඩරය Place කරන්න
              </button>
            </form>

            {orderConfirmation && (
              <div className="order-confirm">
                <strong>ඕඩරය සාර්ථකව ඇතුළත් කරන ලදී!</strong>
                <br />
                Order ID: <strong>{orderConfirmation.order_id}</strong>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
