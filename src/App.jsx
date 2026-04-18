import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  ShoppingBag, Coffee, Book, Trash2, Plus, Minus, User, 
  LogOut, Moon, Sun, X, Lock, ShieldCheck,
  MessageCircle, Edit3, AlertTriangle, 
  Package, Image as ImageIcon, CheckCircle, Mail
} from 'lucide-react';

// --- CONFIGURATION ---
const WHATSAPP_NUMBER = '01555754214';
const ADMIN_PASSWORD = 'kano15@Xel'; 
const FB_LINK = 'https://www.facebook.com/share/1DTuz2JnMD/';
const MAX_ATTEMPTS = 3;
const LOCKOUT_TIME = 10 * 60 * 1000;
const SHEETS_API_URL = 'https://script.google.com/macros/s/AKfycbw3UFFrm-s6pwiKBPpqGU82DhhBBAzfJ6dDEqCg-pY2-pLt6cnA4nHtKWtCj4oDIMhP/exec';
// Shared token to include in requests (server checks this)
const SHEETS_TOKEN = 'Kano2026_Secure_Auth';

// Facebook SVG Icon
const FbIcon = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor">
    <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
  </svg>
);

const App = () => {
  // --- STATE ---
  const [user, setUser] = useState(null);
  const [showUserModal, setShowUserModal] = useState(false);
  const [isAdminAuthenticated, setIsAdminAuthenticated] = useState(false);
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [loginPassword, setLoginPassword] = useState('');
  
  const [attempts, setAttempts] = useState(0);
  const [lockoutUntil, setLockoutUntil] = useState(null);
  const [timeLeft, setTimeLeft] = useState(0);
  const [loginError, setLoginError] = useState(false);

  const [categories, setCategories] = useState(['coffee', 'accessories', 'combos']);
  const [products, setProducts] = useState([
    { id: 1, name: 'توليفة المذاكرة', category: 'coffee', price: 200, discount: 0, description: 'بن وسط 70% أرابيكا + 30% روبوستا', image: '☕', type: 'single' },
    { id: 2, name: 'مسند خشبي للكتب', category: 'accessories', price: 150, discount: 10, description: 'مسند يدوي الصنع للقراءة المريحة', image: '📖', type: 'single' },
    { id: 3, name: 'كومبو القارئ المثالي', category: 'combos', price: 300, discount: 5, description: 'توليفة المذاكرة + مسند خشبي', image: '🎁', type: 'combo' }
  ]);
  
  const [cart, setCart] = useState([]);
  const [orders, setOrders] = useState([]);
  const [remoteOrders, setRemoteOrders] = useState([]);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [view, setView] = useState('store'); 
  const [adminSubView, setAdminSubView] = useState('manage');
  const [darkMode, setDarkMode] = useState(true);
  const [customerInfo, setCustomerInfo] = useState({ name: '', phone: '', address: '' });
  const [orderSubmitting, setOrderSubmitting] = useState(false);
  const [orderSuccessMsg, setOrderSuccessMsg] = useState('');
  const [orderErrorMsg, setOrderErrorMsg] = useState('');
  const [showSuccessScreen, setShowSuccessScreen] = useState(false);
  const [attemptedSubmit, setAttemptedSubmit] = useState(false);
  
  const [editingProduct, setEditingProduct] = useState(null);
  const [showProductModal, setShowProductModal] = useState(false);
  const [newProduct, setNewProduct] = useState({
    name: '', category: 'coffee', price: '', discount: 0, description: '', image: '', type: 'single'
  });
  const [newCatName, setNewCatName] = useState('');

  // --- INIT ---
  useEffect(() => {
    try {
      const savedUser = localStorage.getItem('coffee_user');
      if (savedUser) setUser(JSON.parse(savedUser));
      const savedCats = localStorage.getItem('coffee_categories');
      if (savedCats) setCategories(JSON.parse(savedCats));
      const savedProducts = localStorage.getItem('coffee_products');
      if (savedProducts) setProducts(JSON.parse(savedProducts));
      const savedCart = localStorage.getItem('coffee_cart');
      if (savedCart) setCart(JSON.parse(savedCart));
      const savedOrders = localStorage.getItem('coffee_orders');
      if (savedOrders) setOrders(JSON.parse(savedOrders));
      const adminStatus = localStorage.getItem('admin_auth');
      if (adminStatus === 'true') setIsAdminAuthenticated(true);
      const savedLockout = localStorage.getItem('admin_lockout');
      if (savedLockout && Number(savedLockout) > Date.now()) {
        setLockoutUntil(Number(savedLockout));
      }
    } catch (e) { console.error(e); }
  }, []);

  useEffect(() => {
    if (!lockoutUntil) return;
    const interval = setInterval(() => {
      const remaining = lockoutUntil - Date.now();
      if (remaining <= 0) {
        setLockoutUntil(null); setAttempts(0);
        localStorage.removeItem('admin_lockout'); setTimeLeft(0);
      } else { setTimeLeft(Math.ceil(remaining / 1000)); }
    }, 1000);
    return () => clearInterval(interval);
  }, [lockoutUntil]);

  useEffect(() => { localStorage.setItem('coffee_products', JSON.stringify(products)); }, [products]);
  useEffect(() => { localStorage.setItem('coffee_categories', JSON.stringify(categories)); }, [categories]);
  useEffect(() => { localStorage.setItem('coffee_cart', JSON.stringify(cart)); }, [cart]);
  useEffect(() => { localStorage.setItem('coffee_orders', JSON.stringify(orders)); }, [orders]);
  useEffect(() => { if(user) localStorage.setItem('coffee_user', JSON.stringify(user)); else localStorage.removeItem('coffee_user'); }, [user]);

  // defensive: whenever user opens the cart, ensure the success modal is hidden
  useEffect(() => {
    if (view === 'cart') setShowSuccessScreen(false);
  }, [view]);

  // --- HANDLERS ---
  const getDiscountedPrice = (price, discount) => price - (price * (discount / 100));

  const handleAdminLogin = () => {
    if (lockoutUntil) return;
    if (loginPassword === ADMIN_PASSWORD) {
      setIsAdminAuthenticated(true);
      localStorage.setItem('admin_auth', 'true');
      setShowLoginModal(false); setAttempts(0); setLoginError(false);
      setView('admin'); setLoginPassword('');
    } else {
      setLoginError(true);
      const newAttempts = attempts + 1;
      setAttempts(newAttempts);
      if (newAttempts >= MAX_ATTEMPTS) {
        const until = Date.now() + LOCKOUT_TIME;
        setLockoutUntil(until);
        localStorage.setItem('admin_lockout', until.toString());
      }
      setTimeout(() => setLoginError(false), 2000);
    }
  };

  const handleFakeGoogleLogin = (email) => {
    if (!email || !email.includes('@')) return;
    const newUser = {
      name: email.split('@')[0],
      email,
      avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=${email}`,
    };
    setUser(newUser);
    setCustomerInfo({ ...customerInfo, name: newUser.name });
    setShowUserModal(false);
  };

  // Fetch remote orders from the Google Sheets Web App when admin -> orders view is opened
  useEffect(() => {
    let cancelled = false;
    const fetchOrders = async () => {
      if (!(view === 'admin' && adminSubView === 'orders')) return;
      setOrdersLoading(true);
      try {
        const res = await fetch(SHEETS_API_URL);
        const json = await res.json().catch(() => null);
        let rows = [];
        if (!json) rows = [];
        else if (Array.isArray(json)) rows = json;
        else if (Array.isArray(json.data)) rows = json.data;
        else if (Array.isArray(json.rows)) rows = json.rows;
        else if (Array.isArray(json.orders)) rows = json.orders;

        // If rows is array of arrays (sheet rows), map to objects using expected columns
        const mapped = rows.map(r => {
          if (!r) return null;
          if (Array.isArray(r)) {
            // assume [timestamp, name, phone, address, product]
            return {
              timestamp: r[0],
              name: r[1],
              phone: r[2],
              address: r[3],
              product: r[4],
            };
          }
          // assume object with expected keys
          return {
            timestamp: r.timestamp || r.Time || r.date || r[0] || '',
            name: r.name || r.Name || r.customer || r[1] || '',
            phone: r.phone || r.Phone || r[2] || '',
            address: r.address || r.Address || r[3] || '',
            product: r.product || r.Product || r.items || r[4] || '',
          };
        }).filter(Boolean);

        if (!cancelled) setRemoteOrders(mapped);
      } catch (err) {
        console.error('Failed to fetch remote orders', err);
        if (!cancelled) setRemoteOrders([]);
      } finally {
        if (!cancelled) setOrdersLoading(false);
      }
    };
    fetchOrders();
    return () => { cancelled = true; };
  }, [view, adminSubView]);

  // --- Google Sheets helper (uses top-level SHEETS_API_URL) ---
  const sendOrderToSheet = async (payload) => {
    // ensure token and required fields are present
    const body = { ...payload, token: SHEETS_TOKEN };
    const params = new URLSearchParams();
    ['name', 'phone', 'address', 'product', 'token'].forEach((k) => {
      if (body[k] !== undefined) params.append(k, String(body[k]));
    });

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);

    try {
      const res = await fetch(SHEETS_API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8' },
        body: params.toString(),
        signal: controller.signal,
      });
      clearTimeout(timeout);
      const json = await res.json().catch(() => ({ status: 'error', error: 'invalid_json' }));
      return json;
    } catch (err) {
      clearTimeout(timeout);
      throw err;
    }
  };

  // validate form values: non-empty (trimmed) and must not contain the word 'مجهول'
  const isFormValid = () => {
    const name = (customerInfo.name || '').trim();
    const phone = (customerInfo.phone || '').trim();
    const address = (customerInfo.address || '').trim();
    const forbidden = 'مجهول';
    if (!name || !phone || !address) return false;
    if (name.includes(forbidden) || phone.includes(forbidden) || address.includes(forbidden)) return false;
    return true;
  };

  const handleConfirmOrder = async () => {
    setOrderErrorMsg('');
    setOrderSuccessMsg('');
    setAttemptedSubmit(true);
    setOrderSubmitting(true);

    if (!isFormValid()) {
      setOrderErrorMsg('يرجى ملء جميع البيانات المطلوبة (الاسم، الهاتف، العنوان)');
      setOrderSubmitting(false);
      return;
    }

    const orderId = Math.random().toString(36).substr(2, 6).toUpperCase();
    const cartDetailsForSheet = cart.map(i => `${i.name} (x${i.qty})`).join(' | ');
    const payload = {
      name: (customerInfo.name || '').trim(),
      phone: (customerInfo.phone || '').trim(),
      address: (customerInfo.address || '').trim(),
      product: cartDetailsForSheet,
      // token will be appended by sendOrderToSheet via SHEETS_TOKEN, but include here for clarity
      token: SHEETS_TOKEN,
    };

    try {
      const result = await sendOrderToSheet(payload);
      if (result && (result.status === 'success' || result.status === 'ok')) {
        setOrderSuccessMsg('✅ تم حفظ طلبك في الشيت بنجاح — شكراً لك!');
        setOrders(prev => [{ id: orderId, customer: { ...customerInfo }, items: [...cart], total: cartTotal, status: 'قيد التنفيذ', created_at: new Date().toISOString() }, ...prev]);
        setShowSuccessScreen(true);
        setAttemptedSubmit(false);
      } else {
        const err = result && (result.error || result.message) ? (result.error || result.message) : 'unknown_error';
        setOrderErrorMsg(`❌ خطأ في حفظ الطلب: ${err}`);
      }
    } catch (err) {
      setOrderErrorMsg(`❌ خطأ في الاتصال: ${err && err.message ? err.message : String(err)}`);
    } finally {
      setOrderSubmitting(false);
    }
  };

  const handleContinueShopping = () => {
    setCart([]);
    setShowSuccessScreen(false);
    setView('store');
    setOrderSuccessMsg('');
    setAttemptedSubmit(false);
  };

  const handleOpenWhatsApp = () => {
    if (!cart || cart.length === 0) return;
    const cartDetailsForWA = cart.map(i => `${i.name} (الكمية: ${i.qty})`).join('%0A');
    const message = `طلب متابعة من مكتبة البن☕%0Aالاسم: ${customerInfo.name}%0Aرقم الهاتف: ${customerInfo.phone}%0Aالعنوان: ${customerInfo.address}%0A%0Aالمنتجات:%0A${cartDetailsForWA}%0A%0Aإجمالي السعر: ${cartTotal} ج.م`;
    try { window.open(`https://wa.me/${WHATSAPP_NUMBER}?text=${message}`, '_blank'); } catch (e) { }
  };

  const saveProduct = () => {
    if (editingProduct) {
      setProducts(products.map(p => p.id === editingProduct.id ? { ...newProduct, id: p.id } : p));
    } else {
      setProducts([...products, { ...newProduct, id: Date.now() }]);
    }
    setShowProductModal(false);
  };

  const addCategory = () => {
    if (newCatName && !categories.includes(newCatName)) {
      setCategories([...categories, newCatName]); setNewCatName('');
    }
  };

  const deleteCategory = (cat) => {
    if (window.confirm(`هل تريد حذف فئة "${cat}"؟`)) {
      setCategories(categories.filter(c => c !== cat));
      setProducts(products.filter(p => p.category !== cat));
    }
  };

  const addToCart = (product) => {
    setCart(prev => {
      const existing = prev.find(item => item.id === product.id);
      if (existing) return prev.map(item => item.id === product.id ? { ...item, qty: item.qty + 1 } : item);
      return [...prev, { ...product, qty: 1 }];
    });
  };

  const updateQty = (id, delta) => {
    setCart(prev => prev.map(i => i.id === id ? { ...i, qty: Math.max(1, i.qty + delta) } : i));
  };

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
  };

  const getCatLabel = (cat) => {
    if (cat === 'coffee') return 'ركن القهوة';
    if (cat === 'accessories') return 'إكسسوارات القراءة';
    if (cat === 'combos') return 'عروض الكومبو';
    return cat;
  };

  const getCatIcon = (cat) => {
    if (cat === 'coffee') return <Coffee size={22} className="text-amber-600" />;
    if (cat === 'accessories') return <Book size={22} className="text-amber-600" />;
    return <Package size={22} className="text-amber-600" />;
  };

  const cartTotal = cart.reduce((s, i) => s + (getDiscountedPrice(i.price, i.discount) * i.qty), 0);
  const cartCount = cart.reduce((s, i) => s + i.qty, 0);

  const fadeIn = { initial: { opacity: 0, y: 24 }, animate: { opacity: 1, y: 0 }, exit: { opacity: 0, y: -16 }, transition: { duration: 0.35 } };

  const isDark = darkMode;

  // --- STYLES ---
  const bg = isDark ? '#0c0a09' : '#fafaf8';
  const surface = isDark ? '#1c1917' : '#ffffff';
  const surfaceBorder = isDark ? '#292524' : '#e7e5e4';
  const textPrimary = isDark ? '#fafaf8' : '#1c1917';
  const textMuted = isDark ? '#78716c' : '#a8a29e';
  const navbarBg = isDark ? 'rgba(12,10,9,0.85)' : 'rgba(250,250,248,0.85)';

  return (
    <div
      dir="rtl"
      style={{
        minHeight: '100vh',
        backgroundColor: bg,
        color: textPrimary,
        fontFamily: "'Cairo', 'Tajawal', sans-serif",
        transition: 'background 0.5s, color 0.5s',
        position: 'relative',
      }}
    >
      {/* Google Fonts */}
      <link href="https://fonts.googleapis.com/css2?family=Cairo:wght@300;400;600;700;900&family=Tajawal:wght@300;400;700&display=swap" rel="stylesheet" />

      {/* ===== NAVBAR ===== */}
      <nav style={{
        position: 'fixed', top: 0, right: 0, left: 0, zIndex: 100,
        background: navbarBg,
        backdropFilter: 'blur(20px)',
        borderBottom: `1px solid ${surfaceBorder}`,
        padding: '0 1.5rem',
        height: '68px',
        display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '20px',
      }}>
        {/* Left side */}
                  <div style={{ 
            display: 'flex', 
            alignItems: 'center', 
            justifyContent: 'center',
            gap: '12px',
            width: '100%'
          }}>
          <motion.button
            whileTap={{ scale: 0.85 }}
            onClick={() => setDarkMode(!darkMode)}
            style={{ background: isDark ? '#292524' : '#f5f5f4', border: 'none', cursor: 'pointer', borderRadius: '50%', width: 38, height: 38, display: 'flex', alignItems: 'center', justifyContent: 'center', color: isDark ? '#f59e0b' : '#6366f1' }}
          >
            {isDark ? <Sun size={18} /> : <Moon size={18} />}
          </motion.button>

          <motion.h1
            whileHover={{ scale: 1.03 }}
            onClick={() => setView('store')}
            style={{ fontSize: '1.5rem', fontWeight: 900, cursor: 'pointer', color: '#b45309', margin: 0, letterSpacing: '-0.5px' }}
          >
            مكتبة البن ☕
          </motion.h1>
        </div>

        {/* Right side */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          {/* Social */}
          <div style={{ display: 'flex', gap: '4px', marginLeft: '8px' }}>
            <a href={FB_LINK} target="_blank" rel="noreferrer" style={{ color: '#60a5fa', display: 'flex', alignItems: 'center', padding: '6px', borderRadius: '8px', transition: 'background 0.2s' }}>
              <FbIcon />
            </a>
            <a href={`https://wa.me/${WHATSAPP_NUMBER}`} target="_blank" rel="noreferrer" style={{ color: '#4ade80', display: 'flex', alignItems: 'center', padding: '6px', borderRadius: '8px' }}>
              <MessageCircle size={22} />
            </a>
          </div>

          {/* Admin */}
          <motion.button
            whileTap={{ scale: 0.95 }}
            onClick={() => isAdminAuthenticated ? setView('admin') : setShowLoginModal(true)}
            style={{
              display: 'flex', alignItems: 'center', gap: '6px',
              padding: '8px 14px', borderRadius: '12px', border: 'none', cursor: 'pointer',
              background: view === 'admin' ? '#b45309' : 'transparent',
              color: view === 'admin' ? '#fff' : textMuted,
              fontFamily: "'Cairo', sans-serif", fontSize: '0.9rem', fontWeight: 600,
            }}
          >
            {isAdminAuthenticated ? <ShieldCheck size={18} /> : <Lock size={16} />}
            <span>الإدارة</span>
          </motion.button>

          {/* Cart */}
          <motion.button
            whileTap={{ scale: 0.9 }}
            onClick={() => setView('cart')}
            style={{ position: 'relative', background: 'none', border: 'none', cursor: 'pointer', color: textPrimary, padding: '6px', display: 'flex' }}
          >
            <ShoppingBag size={24} />
            <AnimatePresence>
              {cartCount > 0 && (
                <motion.span
                  initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }}
                  style={{
                    position: 'absolute', top: -4, right: -4,
                    background: '#b45309', color: '#fff',
                    fontSize: '10px', width: 20, height: 20,
                    borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontWeight: 900,
                  }}
                >
                  {cartCount}
                </motion.span>
              )}
            </AnimatePresence>
          </motion.button>

          {/* User */}
          <motion.button
            whileTap={{ scale: 0.9 }}
            onClick={() => setShowUserModal(true)}
            style={{
              background: 'none', border: `2px solid ${isDark ? '#44403c' : '#d6d3d1'}`,
              borderRadius: '50%', cursor: 'pointer', padding: '2px',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              width: 38, height: 38, overflow: 'hidden',
            }}
          >
            {user
              ? <img src={user.avatar} alt="User" style={{ width: '100%', height: '100%', borderRadius: '50%', objectFit: 'cover' }} />
              : <User size={18} style={{ color: textMuted, margin: 2 }} />
            }
          </motion.button>
        </div>
      </nav>

      {/* ===== MAIN CONTENT ===== */}
      <main style={{ paddingTop: '88px', paddingBottom: '60px', maxWidth: '1200px', margin: '0 auto', padding: '88px 20px 60px' }}>
        <AnimatePresence mode="wait">

          {/* ===== STORE VIEW ===== */}
          {view === 'store' && (
            <motion.div key="store" {...fadeIn}>

              {/* Hero */}
              <div style={{ textAlign: 'center', padding: '60px 20px 80px', position: 'relative' }}>
                <motion.div
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.6 }}
                  style={{ fontSize: '4rem', marginBottom: '16px' }}
                >
                  ☕
                </motion.div>
                <motion.h2
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.15 }}
                  style={{ fontSize: 'clamp(2.5rem, 6vw, 4rem)', fontWeight: 900, color: '#b45309', margin: '0 0 16px', lineHeight: 1.1 }}
                >
                  مذاق الهدوء
                </motion.h2>
                <motion.p
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.3 }}
                  style={{ color: textMuted, fontSize: '1.1rem', fontStyle: 'italic', maxWidth: '480px', margin: '0 auto' }}
                >
                  نؤمن أن خلف كل قارئ عظيم، كوب قهوة أعظم.
                </motion.p>
              </div>

              {/* Categories */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '64px' }}>
                {categories.map((cat, catIdx) => {
                  const catProducts = products.filter(p => p.category === cat);
                  if (catProducts.length === 0) return null;
                  return (
                    <motion.section
                      key={cat}
                      initial={{ opacity: 0, y: 30 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: catIdx * 0.1 }}
                    >
                      {/* Section Header */}
                    <div style={{ 
                      display: 'flex', 
                      flexDirection: 'column', 
                      alignItems: 'center', 
                      justifyContent: 'center', 
                      gap: '12px', 
                      marginBottom: '28px',
                      width: '100%' // عشان يضمن إنه واخد عرض الصفحة كلها ويوسط في النص
                    }}>
                      {getCatIcon(cat)}
                      <h3 style={{ fontSize: '1.6rem', fontWeight: 800, margin: 0 }}>
                        {getCatLabel(cat)}
                      </h3>
                    </div>

                      {/* Products Grid */}
                      <div style={{
                        display: 'flex',
                        flexWrap: 'wrap',
                        gap: '24px',
                        justifyContent: 'center',
                        alignItems: 'flex-start',
                        width: '100%',
                      }}>
                        {catProducts.map((product, i) => (
                          <motion.div
                            key={product.id}
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: i * 0.08 }}
                            whileHover={{ y: -6, transition: { duration: 0.2 } }}
                            style={{
                              background: surface,
                              border: `1px solid ${surfaceBorder}`,
                              borderRadius: '24px',
                              overflow: 'hidden',
                              position: 'relative',
                              boxShadow: isDark ? 'none' : '0 4px 24px rgba(0,0,0,0.06)',
                            }}
                          >
                            {/* Discount Badge */}
                            {product.discount > 0 && (
                              <div style={{
                                position: 'absolute', top: '14px', left: '14px',
                                background: '#dc2626', color: '#fff',
                                fontSize: '11px', fontWeight: 800,
                                padding: '4px 10px', borderRadius: '20px', zIndex: 2,
                              }}>
                                خصم {product.discount}%
                              </div>
                            )}

                            {/* Product Image */}
                            <div style={{
                              height: '180px',
                              background: isDark ? '#292524' : '#f5f5f4',
                              display: 'flex', alignItems: 'center', justifyContent: 'center',
                              fontSize: '4rem', overflow: 'hidden',
                            }}>
                              {product.image && product.image.startsWith('http')
                                ? <img src={product.image} alt={product.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                : <span>{product.image || '📦'}</span>
                              }
                            </div>

                            {/* Product Info */}
                            <div style={{ padding: '20px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center' }}>
                              <h4 style={{ fontSize: '1.15rem', fontWeight: 800, margin: '0 0 6px' }}>{product.name}</h4>
                              <p style={{ color: textMuted, fontSize: '0.85rem', margin: '0 0 16px', lineHeight: 1.5, minHeight: '2.5em' }}>{product.description}</p>

                              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '15px', borderTop: `1px solid ${surfaceBorder}`, paddingTop: '16px', width: '100%' }}>
                                <div>
                                  {product.discount > 0 && (
                                    <div style={{ color: textMuted, fontSize: '12px', textDecoration: 'line-through' }}>{product.price} ج.م</div>
                                  )}
                                  <div style={{ fontSize: '1.5rem', fontWeight: 900, color: '#d97706' }}>
                                    {getDiscountedPrice(product.price, product.discount)} ج.م
                                  </div>
                                </div>

                                <motion.button
                                  whileTap={{ scale: 0.9 }}
                                  onClick={() => addToCart(product)}
                                  style={{
                                    background: '#b45309', color: '#fff',
                                    border: 'none', cursor: 'pointer',
                                    borderRadius: '14px', padding: '10px 16px',
                                    display: 'flex', alignItems: 'center', gap: '6px',
                                    fontFamily: "'Cairo', sans-serif",
                                    fontSize: '0.85rem', fontWeight: 700,
                                  }}
                                >
                                  <Plus size={16} />
                                  أضف
                                </motion.button>
                              </div>
                            </div>
                          </motion.div>
                        ))}
                      </div>
                    </motion.section>
                  );
                })}
              </div>
            </motion.div>
          )}

          {/* ===== ADMIN VIEW ===== */}
          {view === 'admin' && isAdminAuthenticated && (
            <motion.div key="admin" {...fadeIn} style={{ display: 'flex', flexDirection: 'column', gap: '28px' }}>
              {/* Admin Header */}
              <div style={{
                background: surface, border: `1px solid ${surfaceBorder}`,
                borderRadius: '24px', padding: '28px 32px',
                display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '16px',
              }}>
                <div>
                  <h2 style={{ fontSize: '1.8rem', fontWeight: 900, margin: '0 0 4px' }}>لوحة التحكم</h2>
                  <p style={{ color: textMuted, margin: 0 }}>أهلاً يا عبدالرحمن 👋</p>
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center' }}>
                  {['manage', 'categories', 'orders'].map(sub => (
                    <button
                      key={sub}
                      onClick={() => setAdminSubView(sub)}
                      style={{
                        padding: '8px 18px', borderRadius: '12px', border: 'none', cursor: 'pointer',
                        background: adminSubView === sub ? '#b45309' : isDark ? '#292524' : '#f5f5f4',
                        color: adminSubView === sub ? '#fff' : textMuted,
                        fontFamily: "'Cairo', sans-serif", fontWeight: 700, fontSize: '0.88rem',
                      }}
                    >
                      {sub === 'manage' ? 'المنتجات' : sub === 'categories' ? 'الفئات' : 'الطلبات'}
                    </button>
                  ))}
                  <button
                    onClick={() => { setIsAdminAuthenticated(false); localStorage.removeItem('admin_auth'); setView('store'); }}
                    style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#ef4444', padding: '8px' }}
                  >
                    <LogOut size={20} />
                  </button>
                </div>
              </div>

              {/* Manage Products */}
              {adminSubView === 'manage' && (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: '16px' }}>
                  <motion.button
                    whileHover={{ borderColor: '#b45309' }}
                    onClick={() => { setEditingProduct(null); setNewProduct({ name: '', category: categories[0], price: '', discount: 0, description: '', image: '', type: 'single' }); setShowProductModal(true); }}
                    style={{
                      minHeight: '220px', border: `2px dashed ${isDark ? '#44403c' : '#d6d3d1'}`,
                      borderRadius: '20px', background: 'none', cursor: 'pointer',
                      display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '12px',
                      color: textMuted, fontFamily: "'Cairo', sans-serif", fontSize: '1rem', fontWeight: 700,
                      transition: 'border-color 0.2s',
                    }}
                  >
                    <Plus size={36} />
                    <span>إضافة منتج</span>
                  </motion.button>

                  {products.map(product => (
                    <div
                      key={product.id}
                      style={{
                        background: surface, border: `1px solid ${surfaceBorder}`,
                        borderRadius: '20px', padding: '18px',
                        display: 'flex', flexDirection: 'column', gap: '12px',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                        <div style={{
                          width: 48, height: 48, borderRadius: '12px',
                          background: isDark ? '#292524' : '#f5f5f4',
                          display: 'flex', alignItems: 'center', justifyContent: 'center',
                          fontSize: '1.6rem', overflow: 'hidden',
                        }}>
                          {product.image && product.image.startsWith('http')
                            ? <img src={product.image} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                            : product.image || '📦'}
                        </div>
                        <div style={{ display: 'flex', gap: '4px' }}>
                          <button onClick={() => { setEditingProduct(product); setNewProduct(product); setShowProductModal(true); }} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#60a5fa', padding: '4px' }}><Edit3 size={16} /></button>
                          <button onClick={() => setProducts(products.filter(p => p.id !== product.id))} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#f87171', padding: '4px' }}><Trash2 size={16} /></button>
                        </div>
                      </div>
                      <div>
                        <h4 style={{ margin: '0 0 4px', fontWeight: 800, fontSize: '0.95rem' }}>{product.name}</h4>
                        <div style={{ fontSize: '11px', color: '#d97706', fontWeight: 700, textTransform: 'uppercase' }}>{product.category}</div>
                      </div>
                      <div style={{ borderTop: `1px solid ${surfaceBorder}`, paddingTop: '12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ fontWeight: 900, fontSize: '1.1rem' }}>{product.price} ج.م</span>
                        {product.type === 'combo' && (
                          <span style={{ background: isDark ? '#451a03' : '#fef3c7', color: '#d97706', fontSize: '10px', padding: '3px 8px', borderRadius: '8px', fontWeight: 800 }}>COMBO</span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Categories */}
              {adminSubView === 'categories' && (
                <div style={{ maxWidth: '520px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '16px' }}>
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <input
                      type="text" placeholder="اسم الفئة الجديدة..."
                      value={newCatName} onChange={e => setNewCatName(e.target.value)}
                      style={{
                        flex: 1, background: surface, border: `1px solid ${surfaceBorder}`,
                        borderRadius: '14px', padding: '12px 16px', outline: 'none',
                        color: textPrimary, fontFamily: "'Cairo', sans-serif", fontSize: '0.95rem',
                      }}
                    />
                    <button
                      onClick={addCategory}
                      style={{ background: '#b45309', color: '#fff', border: 'none', cursor: 'pointer', borderRadius: '14px', padding: '12px 24px', fontFamily: "'Cairo', sans-serif", fontWeight: 800 }}
                    >
                      إضافة
                    </button>
                  </div>
                  {categories.map(cat => (
                    <div
                      key={cat}
                      style={{
                        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                        background: surface, border: `1px solid ${surfaceBorder}`,
                        borderRadius: '14px', padding: '14px 18px',
                      }}
                    >
                      <span style={{ fontWeight: 700, textTransform: 'capitalize' }}>{cat}</span>
                      {!['coffee', 'accessories', 'combos'].includes(cat) && (
                        <button onClick={() => deleteCategory(cat)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#f87171' }}><Trash2 size={18} /></button>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {/* Orders */}
              {adminSubView === 'orders' && (
                <div style={{ background: surface, border: `1px solid ${surfaceBorder}`, borderRadius: '20px', overflow: 'hidden' }}>
                  <div style={{ overflowX: 'auto' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'right', fontSize: '0.9rem' }}>
                      <thead>
                        <tr style={{ borderBottom: `1px solid ${surfaceBorder}` }}>
                          {['الاسم', 'الهاتف', 'العنوان', 'المنتج', 'الوقت'].map(h => (
                            <th key={h} style={{ padding: '16px', color: textMuted, fontWeight: 700 }}>{h}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {ordersLoading ? (
                          <tr><td colSpan={5} style={{ textAlign: 'center', padding: '40px', color: textMuted }}>Loading...</td></tr>
                        ) : (remoteOrders.length === 0 ? (
                          <tr><td colSpan={5} style={{ textAlign: 'center', padding: '40px', color: textMuted }}>No orders found</td></tr>
                        ) : remoteOrders.map((order, idx) => (
                          <tr key={order.id || idx} style={{ borderBottom: `1px solid ${surfaceBorder}` }}>
                            <td style={{ padding: '14px 16px' }}>
                              <div style={{ fontWeight: 800 }}>{order.name || '-'}</div>
                            </td>
                            <td style={{ padding: '14px 16px' }}>{order.phone || '-'}</td>
                            <td style={{ padding: '14px 16px', maxWidth: '260px', overflow: 'hidden', textOverflow: 'ellipsis' }}>{order.address || '-'}</td>
                            <td style={{ padding: '14px 16px', maxWidth: '200px', overflow: 'hidden', textOverflow: 'ellipsis' }}>{order.product || '-'}</td>
                            <td style={{ padding: '14px 16px' }}>{(function(ts){
                                try { const d = new Date(ts); if (!isNaN(d)) return d.toLocaleDateString('ar-EG') + ' ' + d.toLocaleTimeString('ar-EG'); } catch(e){}
                                return String(ts || '');
                              })(order.timestamp)}</td>
                          </tr>
                        ))) }
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </motion.div>
          )}

        </AnimatePresence>
      </main>

      {/* ===== CART OVERLAY ===== */}
      <AnimatePresence>
        {view === 'cart' && (
          <>
            <motion.div
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              onClick={() => setView('store')}
              style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', zIndex: 150, backdropFilter: 'blur(4px)' }}
            />
            <motion.div
              initial={{ x: '-100%' }} animate={{ x: 0 }} exit={{ x: '-100%' }}
              transition={{ type: 'spring', damping: 28, stiffness: 300 }}
              style={{
                position: 'fixed', top: 0, right: 0, bottom: 0, zIndex: 200,
                width: '100%', maxWidth: '440px',
                background: isDark ? '#0c0a09' : '#fff',
                borderLeft: `1px solid ${surfaceBorder}`,
                display: 'flex', flexDirection: 'column',
                padding: '28px', boxShadow: '-8px 0 40px rgba(0,0,0,0.3)',
              }}
            >
              {/* Cart Header */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '28px' }}>
                <h2 style={{ fontSize: '1.8rem', fontWeight: 900, margin: 0 }}>سلة الشراء 🛍️</h2>
                <div style={{ display: 'flex', gap: '8px' }}>
                  {cart.length > 0 && (
                    <button onClick={() => setCart([])} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#f87171', padding: '6px' }}>
                      <Trash2 size={20} />
                    </button>
                  )}
                  <button onClick={() => setView('store')} style={{ background: 'none', border: 'none', cursor: 'pointer', color: textMuted, padding: '6px' }}>
                    <X size={22} />
                  </button>
                </div>
              </div>

              {/* Cart Items */}
              <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {cart.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: '60px 20px', color: textMuted, fontStyle: 'italic' }}>
                    السلة فارغة حالياً.. 🫗
                  </div>
                ) : cart.map(item => (
                  <div
                    key={item.id}
                    style={{
                      display: 'flex', gap: '12px', alignItems: 'center',
                      background: isDark ? '#1c1917' : '#f9f9f9',
                      border: `1px solid ${surfaceBorder}`,
                      borderRadius: '16px', padding: '12px 14px',
                      position: 'relative',
                    }}
                  >
                    <div style={{ width: 44, height: 44, borderRadius: '10px', background: isDark ? '#292524' : '#e7e5e4', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.4rem', overflow: 'hidden', flexShrink: 0 }}>
                      {item.image && item.image.startsWith('http')
                        ? <img src={item.image} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                        : item.image || '📦'}
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontWeight: 800, fontSize: '0.9rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{item.name}</div>
                      <div style={{ color: '#d97706', fontWeight: 800, fontSize: '0.9rem' }}>{getDiscountedPrice(item.price, item.discount)} ج.م</div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', background: isDark ? '#0c0a09' : '#e7e5e4', borderRadius: '10px', padding: '4px' }}>
                      <button onClick={() => { if (item.qty > 1) updateQty(item.id, -1); else setCart(cart.filter(i => i.id !== item.id)); }} style={{ background: 'none', border: 'none', cursor: 'pointer', color: textPrimary, padding: '2px 6px', display: 'flex' }}>
                        <Minus size={14} />
                      </button>
                      <span style={{ minWidth: '20px', textAlign: 'center', fontSize: '13px', fontWeight: 800 }}>{item.qty}</span>
                      <button onClick={() => updateQty(item.id, 1)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: textPrimary, padding: '2px 6px', display: 'flex' }}>
                        <Plus size={14} />
                      </button>
                    </div>
                    <button
                      onClick={() => setCart(cart.filter(i => i.id !== item.id))}
                      style={{ background: '#dc2626', border: 'none', cursor: 'pointer', color: '#fff', borderRadius: '50%', width: 22, height: 22, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}
                    >
                      <X size={12} />
                    </button>
                  </div>
                ))}
              </div>

              {/* Checkout */}
              {cart.length > 0 && (
                <div style={{ borderTop: `1px solid ${surfaceBorder}`, paddingTop: '20px', marginTop: '16px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  {[
                    { placeholder: 'الاسم الكامل', key: 'name', type: 'text' },
                    { placeholder: 'رقم الموبايل', key: 'phone', type: 'tel' },
                  ].map(field => {
                    const val = (customerInfo[field.key] || '').trim();
                    const invalid = attemptedSubmit && (!val || val.includes('مجهول'));
                    return (
                      <div key={field.key} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                        <input
                          type={field.type}
                          placeholder={field.placeholder}
                          value={customerInfo[field.key]}
                          onChange={e => setCustomerInfo({ ...customerInfo, [field.key]: e.target.value })}
                          style={{
                            background: isDark ? '#1c1917' : '#f5f5f4',
                            border: `1px solid ${invalid ? 'crimson' : surfaceBorder}`, borderRadius: '12px',
                            padding: '11px 14px', outline: 'none', color: textPrimary,
                            fontFamily: "'Cairo', sans-serif", fontSize: '0.9rem', width: '100%', boxSizing: 'border-box',
                          }}
                        />
                        {invalid && <div style={{ color: 'crimson', fontSize: 12 }}>هذا الحقل مطلوب</div>}
                      </div>
                    );
                  })}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    <textarea
                      placeholder="العنوان بالتفصيل"
                      value={customerInfo.address}
                      onChange={e => setCustomerInfo({ ...customerInfo, address: e.target.value })}
                      style={{
                        background: isDark ? '#1c1917' : '#f5f5f4',
                        border: `1px solid ${attemptedSubmit && (!(customerInfo.address || '').trim() || (customerInfo.address || '').includes('مجهول')) ? 'crimson' : surfaceBorder}`,
                        borderRadius: '12px',
                        padding: '11px 14px', outline: 'none', color: textPrimary,
                        fontFamily: "'Cairo', sans-serif", fontSize: '0.9rem',
                        width: '100%', boxSizing: 'border-box', height: '80px', resize: 'none',
                      }}
                    />
                    {attemptedSubmit && (!(customerInfo.address || '').trim() || (customerInfo.address || '').includes('مجهول')) && (
                      <div style={{ color: 'crimson', fontSize: 12 }}>يرجى إدخال العنوان بالتفصيل</div>
                    )}
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontWeight: 900, fontSize: '1.15rem' }}>
                    <span>الإجمالي</span>
                    <span style={{ color: '#d97706' }}>{cartTotal} ج.م</span>
                  </div>

                  <motion.button
                    whileTap={{ scale: 0.97 }}
                    onClick={handleConfirmOrder}
                    disabled={orderSubmitting || !isFormValid()}
                    style={{
                      background: orderSubmitting || !isFormValid() ? '#94d3a2' : '#16a34a', color: '#fff', border: 'none', cursor: orderSubmitting || !isFormValid() ? 'not-allowed' : 'pointer',
                      borderRadius: '16px', padding: '14px', width: '100%',
                      fontFamily: "'Cairo', sans-serif", fontSize: '1rem', fontWeight: 800,
                      display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px',
                    }}
                  >
                    <CheckCircle size={20} />
                    {orderSubmitting ? 'جاري الحفظ...' : 'حفظ الطلب'}
                  </motion.button>

                  <div style={{ display: 'flex', gap: '10px', marginTop: 12 }}>
                    <button
                      onClick={handleOpenWhatsApp}
                      disabled={orderSubmitting}
                      style={{
                        flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px',
                        background: '#075e54', color: '#fff', border: 'none', borderRadius: '12px', padding: '10px', cursor: 'pointer', fontWeight: 800,
                      }}
                    >
                      <MessageCircle size={18} />
                      تواصل عبر واتساب (اختياري)
                    </button>

                    <button
                      onClick={() => { setView('store'); }}
                      style={{
                        flex: 0.45, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px',
                        background: 'transparent', color: textMuted, border: `1px solid ${surfaceBorder}`, borderRadius: '12px', padding: '10px', cursor: 'pointer', fontWeight: 800,
                      }}
                    >
                      متابعة التسوّق
                    </button>
                  </div>

                  {orderErrorMsg && <div style={{ color: 'crimson', marginTop: 12 }}>{orderErrorMsg}</div>}
                  {orderSuccessMsg && <div style={{ color: 'green', marginTop: 12, fontWeight: 800 }}>{orderSuccessMsg}</div>}
                </div>
              )}
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* ===== SUCCESS SCREEN ===== */}
      <AnimatePresence>
        {showSuccessScreen && orderSuccessMsg && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            style={{ position: 'fixed', inset: 0, zIndex: 400, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(0,0,0,0.6)' }}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.95, opacity: 0 }}
              transition={{ duration: 0.35 }}
              style={{ width: '100%', maxWidth: 520, background: isDark ? '#0b1112' : '#fff', color: isDark ? '#e6eef0' : '#000', borderRadius: 20, padding: 28, textAlign: 'center', border: isDark ? `1px solid rgba(255,255,255,0.04)` : `1px solid ${surfaceBorder}`, boxShadow: isDark ? '0 10px 30px rgba(2,6,23,0.6)' : '0 8px 24px rgba(2,6,23,0.08)' }}
            >
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 18 }}>
                <CheckCircle size={64} style={{ color: '#22c55e' }} />
                <h2 style={{ margin: 0, fontSize: '1.6rem', fontWeight: 900, color: isDark ? '#e6eef0' : undefined }}>تم تأكيد الطلب وحفظه بنجاح!</h2>
                <p style={{ color: isDark ? '#9ca3af' : textMuted, maxWidth: 420 }}>طلبك محفوظ آمن. شكرًا لك على الشراء — سنقوم بمعالجة الطلب قريبًا.</p>

                <div style={{ display: 'flex', gap: 12, marginTop: 8, width: '100%' }}>
                  <button onClick={handleContinueShopping} style={{ flex: 1, background: '#b45309', color: '#fff', border: 'none', padding: '12px 16px', borderRadius: 12, fontWeight: 800 }}>متابعة التسوق</button>
                  <button onClick={handleOpenWhatsApp} style={{ flex: 1, background: '#075e54', color: '#fff', border: 'none', padding: '12px 16px', borderRadius: 12, fontWeight: 800 }}>تواصل عبر واتساب</button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ===== USER MODAL ===== */}
      <AnimatePresence>
        {showUserModal && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            style={{ position: 'fixed', inset: 0, zIndex: 300, background: 'rgba(0,0,0,0.85)', backdropFilter: 'blur(8px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '24px' }}
          >
            <motion.div
              initial={{ scale: 0.9, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.9, y: 20 }}
              style={{ background: isDark ? '#1c1917' : '#fff', borderRadius: '28px', border: `1px solid ${surfaceBorder}`, padding: '32px', width: '100%', maxWidth: '400px' }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '28px' }}>
                <h3 style={{ fontSize: '1.4rem', fontWeight: 900, margin: 0 }}>حسابك الشخصي</h3>
                <button onClick={() => setShowUserModal(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: textMuted }}><X /></button>
              </div>

              {user ? (
                <div style={{ textAlign: 'center', display: 'flex', flexDirection: 'column', gap: '20px', alignItems: 'center' }}>
                  <img src={user.avatar} alt="Avatar" style={{ width: 80, height: 80, borderRadius: '50%', border: '3px solid #b45309' }} />
                  <div>
                    <h4 style={{ fontSize: '1.2rem', fontWeight: 800, margin: '0 0 4px' }}>{user.name}</h4>
                    <p style={{ color: textMuted, margin: 0 }}>{user.email}</p>
                  </div>
                  <div style={{ background: isDark ? '#052e16' : '#f0fdf4', color: '#22c55e', borderRadius: '12px', padding: '12px 20px', display: 'flex', alignItems: 'center', gap: '8px', width: '100%', justifyContent: 'center', fontWeight: 700 }}>
                    <CheckCircle size={18} /> الحساب موثق وجاهز
                  </div>
                  <button
                    onClick={() => { setUser(null); localStorage.removeItem('coffee_user'); }}
                    style={{ background: isDark ? '#450a0a' : '#fef2f2', color: '#f87171', border: 'none', borderRadius: '12px', padding: '12px', width: '100%', fontFamily: "'Cairo', sans-serif", fontWeight: 800, cursor: 'pointer', fontSize: '0.95rem' }}
                  >
                    تسجيل الخروج
                  </button>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                  <p style={{ color: textMuted, textAlign: 'center', margin: 0, lineHeight: 1.6 }}>سجل دخولك لتتمكن من تتبع طلباتك بسهولة.</p>
                  <div style={{ position: 'relative' }}>
                    <Mail size={18} style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', color: textMuted }} />
                    <input
                      type="email" id="gmail-input" placeholder="Gmail الخاص بك"
                      style={{
                        width: '100%', boxSizing: 'border-box',
                        background: isDark ? '#0c0a09' : '#f5f5f4',
                        border: `1px solid ${surfaceBorder}`, borderRadius: '14px',
                        padding: '13px 14px 13px 42px', outline: 'none', color: textPrimary,
                        fontFamily: "'Cairo', sans-serif", fontSize: '0.95rem',
                      }}
                    />
                  </div>
                  <button
                    onClick={() => handleFakeGoogleLogin(document.getElementById('gmail-input').value)}
                    style={{
                      background: '#fff', color: '#000', border: '1px solid #e5e7eb',
                      borderRadius: '14px', padding: '13px', cursor: 'pointer',
                      display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px',
                      fontFamily: "'Cairo', sans-serif", fontWeight: 700, fontSize: '0.95rem',
                    }}
                  >
                    <img src="https://www.gstatic.com/images/branding/product/1x/googleg_48dp.png" style={{ width: 22 }} alt="google" />
                    التسجيل عبر جوجل
                  </button>
                </div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ===== ADMIN LOGIN MODAL ===== */}
      <AnimatePresence>
        {showLoginModal && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            style={{ position: 'fixed', inset: 0, zIndex: 300, background: 'rgba(0,0,0,0.95)', backdropFilter: 'blur(16px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '24px' }}
          >
            <motion.div
              initial={{ scale: 0.9 }} animate={{ scale: 1 }}
              style={{ background: isDark ? '#1c1917' : '#fff', borderRadius: '28px', border: `1px solid ${surfaceBorder}`, padding: '36px', width: '100%', maxWidth: '360px', textAlign: 'center' }}
            >
              {lockoutUntil ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', alignItems: 'center' }}>
                  <div style={{ width: 72, height: 72, background: '#450a0a', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <AlertTriangle size={36} style={{ color: '#f87171' }} />
                  </div>
                  <h3 style={{ fontSize: '1.5rem', fontWeight: 900, color: '#f87171', margin: 0 }}>تم حظر الوصول</h3>
                  <div style={{ fontSize: '3rem', fontWeight: 900, background: isDark ? '#0c0a09' : '#f5f5f4', padding: '20px 40px', borderRadius: '20px', fontFamily: 'monospace', letterSpacing: '4px' }}>
                    {formatTime(timeLeft)}
                  </div>
                  <button onClick={() => setShowLoginModal(false)} style={{ color: textMuted, background: 'none', border: 'none', cursor: 'pointer', fontFamily: "'Cairo', sans-serif" }}>إغلاق</button>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', alignItems: 'center' }}>
                  <div style={{ width: 60, height: 60, background: isDark ? '#292524' : '#fef3c7', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <Lock size={26} style={{ color: '#b45309' }} />
                  </div>
                  <h3 style={{ fontSize: '1.5rem', fontWeight: 900, margin: 0 }}>منطقة الإدارة</h3>

                  <AnimatePresence>
                    {loginError ? (
                      <motion.div
                        initial={{ x: 0 }} animate={{ x: [-10, 10, -8, 8, 0] }}
                        transition={{ duration: 0.4 }}
                        style={{ color: '#ef4444', fontWeight: 900, fontSize: '1.2rem' }}
                      >
                        ❌ كلمة سر خاطئة!
                      </motion.div>
                    ) : (
                      <p style={{ color: textMuted, margin: 0, fontSize: '0.88rem' }}>المحاولات المتبقية: {MAX_ATTEMPTS - attempts}</p>
                    )}
                  </AnimatePresence>

                  <input
                    type="password" value={loginPassword}
                    onChange={e => setLoginPassword(e.target.value)}
                    onKeyDown={e => e.key === 'Enter' && handleAdminLogin()}
                    placeholder="كلمة السر"
                    style={{
                      width: '100%', boxSizing: 'border-box',
                      background: isDark ? '#0c0a09' : '#f5f5f4',
                      border: `1px solid ${loginError ? '#ef4444' : surfaceBorder}`, borderRadius: '14px',
                      padding: '14px', textAlign: 'center', outline: 'none', color: textPrimary,
                      fontFamily: "'Cairo', sans-serif", fontSize: '1rem', letterSpacing: '4px',
                    }}
                  />
                  <div style={{ display: 'flex', gap: '10px', width: '100%' }}>
                    <button
                      onClick={handleAdminLogin}
                      style={{ flex: 1, background: '#b45309', color: '#fff', border: 'none', borderRadius: '14px', padding: '14px', fontFamily: "'Cairo', sans-serif", fontWeight: 800, cursor: 'pointer', fontSize: '1rem' }}
                    >
                      دخول
                    </button>
                    <button
                      onClick={() => setShowLoginModal(false)}
                      style={{ padding: '14px 18px', background: 'none', border: 'none', cursor: 'pointer', color: textMuted, fontFamily: "'Cairo', sans-serif" }}
                    >
                      إلغاء
                    </button>
                  </div>
                </div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ===== PRODUCT MODAL ===== */}
      <AnimatePresence>
        {showProductModal && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            style={{ position: 'fixed', inset: 0, zIndex: 300, background: 'rgba(0,0,0,0.85)', backdropFilter: 'blur(8px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '24px', overflowY: 'auto' }}
          >
            <motion.div
              initial={{ scale: 0.95, y: 20 }} animate={{ scale: 1, y: 0 }}
              style={{ background: isDark ? '#1c1917' : '#fff', borderRadius: '28px', border: `1px solid ${surfaceBorder}`, padding: '32px', width: '100%', maxWidth: '640px', margin: 'auto' }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
                <h3 style={{ fontSize: '1.4rem', fontWeight: 900, margin: 0 }}>{editingProduct ? 'تعديل المنتج' : 'إضافة منتج جديد'}</h3>
                <button onClick={() => setShowProductModal(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: textMuted }}><X /></button>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                {[
                  { label: 'اسم المنتج', key: 'name', type: 'text' },
                ].map(f => (
                  <div key={f.key} style={{ gridColumn: '1 / -1' }}>
                    <label style={{ fontSize: '11px', color: textMuted, display: 'block', marginBottom: '6px', paddingRight: '4px' }}>{f.label}</label>
                    <input
                      type={f.type} value={newProduct[f.key]}
                      onChange={e => setNewProduct({ ...newProduct, [f.key]: e.target.value })}
                      style={{ width: '100%', boxSizing: 'border-box', background: isDark ? '#0c0a09' : '#f5f5f4', border: `1px solid ${surfaceBorder}`, borderRadius: '12px', padding: '11px 14px', outline: 'none', color: textPrimary, fontFamily: "'Cairo', sans-serif" }}
                    />
                  </div>
                ))}

                <div>
                  <label style={{ fontSize: '11px', color: textMuted, display: 'block', marginBottom: '6px' }}>الفئة</label>
                  <select value={newProduct.category} onChange={e => setNewProduct({ ...newProduct, category: e.target.value })}
                    style={{ width: '100%', background: isDark ? '#0c0a09' : '#f5f5f4', border: `1px solid ${surfaceBorder}`, borderRadius: '12px', padding: '11px 14px', outline: 'none', color: textPrimary, fontFamily: "'Cairo', sans-serif" }}
                  >
                    {categories.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>

                <div>
                  <label style={{ fontSize: '11px', color: textMuted, display: 'block', marginBottom: '6px' }}>نوع المنتج</label>
                  <div style={{ display: 'flex', gap: '8px' }}>
                    {['single', 'combo'].map(t => (
                      <button
                        key={t}
                        onClick={() => setNewProduct({ ...newProduct, type: t })}
                        style={{
                          flex: 1, padding: '11px', border: `1px solid ${newProduct.type === t ? '#b45309' : surfaceBorder}`,
                          borderRadius: '12px', cursor: 'pointer',
                          background: newProduct.type === t ? '#b45309' : 'transparent',
                          color: newProduct.type === t ? '#fff' : textMuted,
                          fontFamily: "'Cairo', sans-serif", fontWeight: 700, fontSize: '0.85rem',
                        }}
                      >
                        {t === 'single' ? 'فردي' : 'كومبو'}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label style={{ fontSize: '11px', color: textMuted, display: 'block', marginBottom: '6px' }}>السعر (ج.م)</label>
                  <input type="number" value={newProduct.price} onChange={e => setNewProduct({ ...newProduct, price: Number(e.target.value) })}
                    style={{ width: '100%', boxSizing: 'border-box', background: isDark ? '#0c0a09' : '#f5f5f4', border: `1px solid ${surfaceBorder}`, borderRadius: '12px', padding: '11px 14px', outline: 'none', color: textPrimary, fontFamily: "'Cairo', sans-serif" }}
                  />
                </div>

                <div>
                  <label style={{ fontSize: '11px', color: textMuted, display: 'block', marginBottom: '6px' }}>الخصم %</label>
                  <input type="number" value={newProduct.discount} onChange={e => setNewProduct({ ...newProduct, discount: Number(e.target.value) })}
                    style={{ width: '100%', boxSizing: 'border-box', background: isDark ? '#0c0a09' : '#f5f5f4', border: `1px solid ${surfaceBorder}`, borderRadius: '12px', padding: '11px 14px', outline: 'none', color: textPrimary, fontFamily: "'Cairo', sans-serif" }}
                  />
                </div>

                <div style={{ gridColumn: '1 / -1' }}>
                  <label style={{ fontSize: '11px', color: textMuted, display: 'block', marginBottom: '6px' }}>رابط الصورة أو إيموجي</label>
                  <input value={newProduct.image} onChange={e => setNewProduct({ ...newProduct, image: e.target.value })} placeholder="https://... أو ☕"
                    style={{ width: '100%', boxSizing: 'border-box', background: isDark ? '#0c0a09' : '#f5f5f4', border: `1px solid ${surfaceBorder}`, borderRadius: '12px', padding: '11px 14px', outline: 'none', color: textPrimary, fontFamily: "'Cairo', sans-serif" }}
                  />
                </div>

                <div style={{ gridColumn: '1 / -1' }}>
                  <label style={{ fontSize: '11px', color: textMuted, display: 'block', marginBottom: '6px' }}>الوصف</label>
                  <textarea value={newProduct.description} onChange={e => setNewProduct({ ...newProduct, description: e.target.value })}
                    style={{ width: '100%', boxSizing: 'border-box', background: isDark ? '#0c0a09' : '#f5f5f4', border: `1px solid ${surfaceBorder}`, borderRadius: '12px', padding: '11px 14px', outline: 'none', color: textPrimary, fontFamily: "'Cairo', sans-serif", height: '80px', resize: 'none' }}
                  />
                </div>
              </div>

              <button
                onClick={saveProduct}
                style={{ width: '100%', background: '#b45309', color: '#fff', border: 'none', borderRadius: '16px', padding: '15px', marginTop: '20px', fontFamily: "'Cairo', sans-serif", fontWeight: 800, fontSize: '1rem', cursor: 'pointer' }}
              >
                حفظ التغييرات ✓
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ===== FOOTER ===== */}
      <footer style={{ borderTop: `1px solid ${surfaceBorder}`, padding: '40px 20px', textAlign: 'center', display: 'flex', flexDirection: 'column', gap: '16px', alignItems: 'center' }}>
        <div style={{ display: 'flex', gap: '16px', justifyContent: 'center' }}>
          <a href={FB_LINK} target="_blank" rel="noreferrer" style={{ color: textMuted, transition: 'color 0.2s' }} onMouseEnter={e => e.target.style.color = '#60a5fa'} onMouseLeave={e => e.target.style.color = textMuted}>
            <FbIcon />
          </a>
          <a href={`https://wa.me/${WHATSAPP_NUMBER}`} target="_blank" rel="noreferrer" style={{ color: textMuted }} onMouseEnter={e => e.target.style.color = '#4ade80'} onMouseLeave={e => e.target.style.color = textMuted}>
            <MessageCircle size={22} />
          </a>
        </div>
        <p style={{ color: textMuted, fontSize: '11px', textTransform: 'uppercase', letterSpacing: '2px', margin: 0, fontFamily: 'monospace' }}>
          مكتبة البن · تصميم وإدارة عبدالرحمن © 2024
        </p>
      </footer>
    </div>
  );
};

export default App;
